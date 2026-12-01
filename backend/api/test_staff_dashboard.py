from decimal import Decimal

from rest_framework.test import APITestCase

from api.models import OutingType, PitcherOuting, PitcherRiskAssessment, Role, Team, User


def _score_outing(pitcher, date, probability, outing_type=OutingType.GAME):
    outing = PitcherOuting.objects.create(
        pitcher=pitcher,
        outing_type=outing_type,
        date=date,
        pitch_count=80,
        avg_velocity="92.00",
        rest_days=4,
    )
    if probability is not None:
        PitcherRiskAssessment.objects.create(
            outing=outing,
            probability=Decimal(probability),
            model_name="logistic_regression",
        )
    return outing


class StaffDashboardApiTests(APITestCase):
    def setUp(self):
        team = Team.objects.create(name="Gators")

        self.manager = User.objects.create_user(
            username="dash_manager",
            password="test-password",
            role=Role.MANAGER,
            team=team,
        )

        self.admin = User.objects.create_user(
            username="dash_admin",
            password="test-password",
            role=Role.ADMIN,
        )

        self.ace = User.objects.create_user(
            username="ace",
            password="test-password",
            role=Role.PITCHER,
            team=team,
        )

        self.reliever = User.objects.create_user(
            username="reliever",
            password="test-password",
            role=Role.PITCHER,
            team=team,
        )

        self.rookie = User.objects.create_user(
            username="rookie",
            password="test-password",
            role=Role.PITCHER,
            team=team,
        )

        _score_outing(self.ace, "2026-11-01", "0.20")
        _score_outing(self.ace, "2026-11-08", "0.74")
        _score_outing(self.reliever, "2026-11-05", "0.31")
        _score_outing(self.reliever, "2026-11-09", None, OutingType.TRAINING)

    def _by_username(self, data):
        return {row["username"]: row for row in data}

    def test_staff_sees_every_pitcher_with_latest_risk(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.get("/api/pitchers/")

        self.assertEqual(response.status_code, 200)
        rows = self._by_username(response.data)
        self.assertEqual(set(rows), {"ace", "reliever", "rookie"})

        self.assertAlmostEqual(float(rows["ace"]["latest_risk_score"]), 0.74)
        self.assertEqual(rows["ace"]["latest_risk_date"], "2026-11-08")
        self.assertEqual(rows["ace"]["risk_level"], "high")
        self.assertEqual(rows["ace"]["team_name"], "Gators")

        self.assertAlmostEqual(float(rows["reliever"]["latest_risk_score"]), 0.31)
        self.assertEqual(rows["reliever"]["risk_level"], "normal")

        self.assertIsNone(rows["rookie"]["latest_risk_score"])
        self.assertIsNone(rows["rookie"]["risk_level"])

    def test_admin_can_view_dashboard(self):
        self.client.force_authenticate(user=self.admin)

        response = self.client.get("/api/pitchers/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 3)

    def test_pitcher_cannot_view_dashboard(self):
        self.client.force_authenticate(user=self.ace)

        response = self.client.get("/api/pitchers/")

        self.assertEqual(response.status_code, 403)

    def test_anonymous_cannot_view_dashboard(self):
        response = self.client.get("/api/pitchers/")

        self.assertEqual(response.status_code, 401)
