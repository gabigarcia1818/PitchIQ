from django.utils import timezone
from django.db import transaction, IntegrityError
from django.db.models import OuterRef, Subquery
from .risk_scoring import recalculate_risk
from .access import pitchers_for

from rest_framework import viewsets, generics
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import PitcherOuting, PitcherDailyCheckIn, Role, HighRiskAlert, OutingType, PitcherRiskAssessment, User, Team
from .permissions import IsStaffRole, IsPitcher, IsStaffRoleOrPitcher
from .serializers import (
    PitcherOutingSerializer,
    PitcherDailyCheckInSerializer,
    MeSerializer,
    RegisterSerializer,
    RoleTokenSerializer,
    HighRiskAlertSerializer,
    TeamCreateSerializer,
    TeamListSerializer,
    PitcherSummarySerializer
)


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok"})

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

class TeamCreateView(generics.CreateAPIView):
    serializer_class = TeamCreateSerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        user = self.request.user

        if user.role != Role.MANAGER:
            raise ValidationError(
                {"detail": "Only managers can create a team."}
            )

        if user.team is not None:
            raise ValidationError(
                {"detail": "You already belong to a team."}
            )

        team = serializer.save()
        user.team = team
        user.save(update_fields=["team"])

class TeamListView(generics.ListAPIView):
    queryset = Team.objects.all().order_by("name")
    serializer_class = TeamListSerializer
    permission_classes = [AllowAny]

class LoginView(TokenObtainPairView):
    serializer_class = RoleTokenSerializer

class MeView(generics.RetrieveAPIView):
    serializer_class = MeSerializer
    permission_classes = [IsAuthenticated]


    def get_object(self):
        return self.request.user

class StaffPitcherListView(generics.ListAPIView):
    permission_classes = [IsStaffRole]

    def get_queryset(self):
        return pitchers_for(self.request.user).order_by("username")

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
    def get_queryset(self):
        return PitcherOuting.objects.select_related(
            "pitcher"
        ).filter(
            pitcher__in=pitchers_for(self.request.user)
        )
    serializer_class = PitcherOutingSerializer
    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [IsStaffRoleOrPitcher()]
        return [IsStaffRole()]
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

class PitcherDailyCheckInViewSet(viewsets.ModelViewSet):
    serializer_class = PitcherDailyCheckInSerializer
    permission_classes = [IsPitcher]

    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        return PitcherDailyCheckIn.objects.filter(pitcher=self.request.user)

    def get_permissions(self):
        permissions = super().get_permissions()

        if self.action == "create":
            permissions.append(IsPitcher())

        return permissions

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
    def get_queryset(self):
        return HighRiskAlert.objects.select_related(
            "pitcher",
            "risk_assessment",
            "risk_assessment__outing",
        ).filter(
            pitcher__in=pitchers_for(self.request.user)
        )

    @action(detail=True, methods=["post"])
    def acknowledge(self, request, pk=None):
        alert = self.get_object()
        if alert.acknowledged_at is None:
            alert.acknowledged_at = timezone.now()
            alert.acknowledged_by = request.user
            alert.save(update_fields=["acknowledged_at", "acknowledged_by"])
        return Response(self.get_serializer(alert).data)


class PitcherViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PitcherSummarySerializer
    permission_classes = [IsStaffRole]

    def get_queryset(self):
        latest = PitcherRiskAssessment.objects.filter(
            outing__pitcher=OuterRef("pk"),
        ).order_by("-outing__date", "-outing__created_at")
        return (
            pitchers_for(self.request.user)
            .select_related("team")
            .annotate(
                latest_risk_score=Subquery(latest.values("probability")[:1]),
                latest_risk_date=Subquery(latest.values("outing__date")[:1]),
            )
            .order_by("username")
        )
