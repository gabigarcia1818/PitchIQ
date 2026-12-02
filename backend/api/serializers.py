from rest_framework import serializers
from .models import PitcherOuting, PitcherDailyCheckIn, HighRiskAlert, PitcherRiskAssessment, User, Team
from django.contrib.auth.password_validation import validate_password
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from .models import Role
from .alerts import is_high_risk
from .access import pitchers_for

## For registering or creating a new user

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])
    team_name = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=False,
    )

    team = serializers.PrimaryKeyRelatedField(
        queryset=Team.objects.all(),
        write_only=True,
        required=False,
    )

    role = serializers.ChoiceField(
        choices=[(Role.PITCHER, "Pitcher"), (Role.MANAGER, "Manager")],
        default=Role.PITCHER,
    )

    class Meta:
        model = User
        fields = ["id", "username", "email", "password", "role", "team_name", "team"]
        read_only_fields = ["id"]

    def validate(self, attrs):
        role = attrs.get("role", Role.PITCHER)
        team_name = attrs.get("team_name", "").strip()
        team = attrs.get("team")

        if role == Role.MANAGER:
            if not team_name:
                raise serializers.ValidationError({
                    "team_name": "Managers must provide a team name."
                })

            if team:
                raise serializers.ValidationError({
                    "team": "Managers cannot select an existing team."
                })

            if Team.objects.filter(name__iexact=team_name).exists():
                raise serializers.ValidationError({
                    "team_name": "A team with this name already exists."
                })

        elif role == Role.PITCHER:
            if not team:
                raise serializers.ValidationError({
                    "team": "Pitchers must select a team."
                })

            if team_name:
                raise serializers.ValidationError({
                    "team_name": "Pitchers cannot create a team."
                })

        attrs["team_name"] = team_name
        return attrs

    def create(self, validated_data):
        team_name = validated_data.pop("team_name", "")

        if validated_data.get("role") == Role.MANAGER:
            team = Team.objects.create(name=team_name)
            validated_data["team"] = team

        return User.objects.create_user(**validated_data)


class TeamCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Team
        fields = ["id", "name"]
        read_only_fields = ["id"]

    def validate_name(self, value):
        if Team.objects.filter(name__iexact=value.strip()).exists():
            raise serializers.ValidationError(
                "A team with this name already exists."
            )
        return value.strip()

class TeamListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Team
        fields = ["id", "name"]

## For getting an authenticated user's information
class MeSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "email", "role", "team"]
        read_only_fields = fields

## Generating a JWT token
class RoleTokenSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token["role"] = user.role
        return token

class PitcherRiskAssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = PitcherRiskAssessment
        fields = ["probability", "model_name", "calculated_at"]

class PitcherOutingSerializer(serializers.ModelSerializer):
    pitcher_username = serializers.CharField(source="pitcher.username", read_only=True)
    risk_assessment = PitcherRiskAssessmentSerializer(read_only=True, allow_null=True)

    class Meta:
        model = PitcherOuting
        fields = [
            "id",
            "pitcher",
            "pitcher_username",
            "outing_type",
            "date",
            "opponent",
            "innings",
            "pitch_count",
            "avg_velocity",
            "rest_days",
            "notes",
            "batters_faced",
            "innings_pitched_approx",
            "max_velo",
            "min_velo",
            "velo_std",
            "avg_spin",
            "max_spin",
            "avg_extension",
            "avg_release_pos_x",
            "avg_release_pos_z",
            "fastball_pct",
            "avg_fastball_velo",
            "max_fastball_velo",
            "risk_assessment",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "pitcher_username", "created_at", "updated_at", "risk_assessment"]

    def validate_pitcher(self, pitcher):
        user = self.context["request"].user

        if not pitchers_for(user).filter(pk=pitcher.pk).exists():
            raise serializers.ValidationError(
                "You do not have access to this pitcher."
            )

        return pitcher

class PitcherDailyCheckInSerializer(serializers.ModelSerializer):
    pitcher_username = serializers.CharField(source="pitcher.username", read_only=True)
    class Meta:
        model = PitcherDailyCheckIn
        fields = [
            "id",
            "pitcher",
            "pitcher_username",
            "date",
            "soreness",
            "fatigue",
            "sleep_hours",
            "sleep_quality",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "pitcher", "date", "created_at", "updated_at"]

class HighRiskAlertSerializer(serializers.ModelSerializer):
    pitcher_username = serializers.CharField(source="pitcher.username", read_only=True)
    outing = serializers.IntegerField(source="risk_assessment.outing_id", read_only=True)
    outing_date = serializers.DateField(source="risk_assessment.outing.date", read_only=True)
    acknowledged = serializers.BooleanField(read_only=True)
    acknowledged_by_username = serializers.CharField(
        source="acknowledged_by.username", read_only=True, default=None
    )

    class Meta:
        model = HighRiskAlert
        fields = [
            "id",
            "pitcher",
            "pitcher_username",
            "risk_score",
            "outing",
            "outing_date",
            "created_at",
            "acknowledged",
            "acknowledged_at",
            "acknowledged_by",
            "acknowledged_by_username",
        ]
        read_only_fields = fields

class PitcherSummarySerializer(serializers.ModelSerializer):
    team_name = serializers.CharField(source="team.name", read_only=True, default=None)
    latest_risk_score = serializers.DecimalField(max_digits=7, decimal_places=6, read_only=True)
    latest_risk_date = serializers.DateField(read_only=True)
    risk_level = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "team",
            "team_name",
            "latest_risk_score",
            "latest_risk_date",
            "risk_level",
        ]
        read_only_fields = fields

    def get_risk_level(self, obj):
        if obj.latest_risk_score is None:
            return None
        return "high" if is_high_risk(obj.latest_risk_score) else "normal"
