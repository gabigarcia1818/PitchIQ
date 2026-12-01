from django.utils import timezone
from django.db import transaction, IntegrityError
from django.db.models import OuterRef, Subquery
from .risk_scoring import recalculate_risk

from rest_framework import viewsets, generics
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.views import TokenObtainPairView


from .models import HighRiskAlert, PitcherOuting, PitcherDailyCheckIn, OutingType, PitcherRiskAssessment, Role, User
from .serializers import PitcherOutingSerializer, PitcherDailyCheckInSerializer, MeSerializer, RegisterSerializer, RoleTokenSerializer, HighRiskAlertSerializer, PitcherSummarySerializer
from .permissions import IsStaffRole, IsPitcher

@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok"})

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

class LoginView(TokenObtainPairView):
    serializer_class = RoleTokenSerializer

class MeView(generics.RetrieveAPIView):
    serializer_class = MeSerializer

    def get_object(self):
        return self.request.user

class StaffPitcherListView(generics.ListAPIView):
    permission_classes = [IsStaffRole]

    def get_queryset(self):
        return User.objects.filter(role=Role.PITCHER).order_by("username")

    def list(self, request, *args, **kwargs):
        pitchers = self.get_queryset()
        return Response([
            {
                "id": pitcher.id,
                "name": pitcher.username,
            }
            for pitcher in pitchers
        ])

class PitcherOutingViewSet(viewsets.ModelViewSet):
    queryset = PitcherOuting.objects.select_related("pitcher")
    serializer_class = PitcherOutingSerializer
    permission_classes = [IsStaffRole]
    filterset_fields = ["pitcher", "outing_type", "date"]

    def _save_and_update_risk(self, serializer):
        with transaction.atomic():
            outing = serializer.save()

            if outing.outing_type == OutingType.GAME:
                recalculate_risk(outing)
            else:
                PitcherRiskAssessment.objects.filter(outing=outing).delete()

    def perform_create(self, serializer):
        self._save_and_update_risk(serializer)

    def perform_update(self, serializer):
        self._save_and_update_risk(serializer)

    def perform_create(self, serializer):
        serializer.save()

class PitcherDailyCheckInViewSet(viewsets.ModelViewSet):
    serializer_class = PitcherDailyCheckInSerializer
    permission_classes = [IsPitcher]

    def get_queryset(self):
        return PitcherDailyCheckIn.objects.filter(pitcher=self.request.user)

    def perform_create(self, serializer):
        pitcher = self.request.user
        today = timezone.localdate()
        already_checked_in = PitcherDailyCheckIn.objects.filter(
            pitcher=pitcher,
            date=today,
        ).exists()

        if already_checked_in:
            raise ValidationError({"detail": "You have already checked in."})

        try:
            with transaction.atomic():
                serializer.save(
                    pitcher=pitcher,
                    date=today,
                )
        except IntegrityError:
            duplicate_exists = PitcherDailyCheckIn.objects.filter(
                pitcher=pitcher,
                date=today,
            ).exists()

            if duplicate_exists:
                raise ValidationError({"detail": "You have already checked in."})
            raise

    def perform_destroy(self, instance):
        if instance.date != timezone.localdate():
            raise ValidationError(
                {"detail": "Only today's check-in can be deleted and replaced."}
            )
        instance.delete()

class HighRiskAlertViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = HighRiskAlertSerializer
    permission_classes = [IsStaffRole]
    queryset = HighRiskAlert.objects.select_related(
        "pitcher",
        "risk_assessment",
        "risk_assessment__outing",
    )

class PitcherViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PitcherSummarySerializer
    permission_classes = [IsStaffRole]

    def get_queryset(self):
        latest = PitcherRiskAssessment.objects.filter(
            outing__pitcher=OuterRef("pk"),
        ).order_by("-outing__date", "-outing__created_at")
        return (
            User.objects.filter(role=Role.PITCHER)
            .select_related("team")
            .annotate(
                latest_risk_score=Subquery(latest.values("probability")[:1]),
                latest_risk_date=Subquery(latest.values("outing__date")[:1]),
            )
            .order_by("username")
        )
