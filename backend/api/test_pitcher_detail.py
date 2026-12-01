from decimal import Decimal

from rest_framework.test import APITestCase

from api.models import OutingType, PitcherOuting, PitcherRiskAssessment, Role, Team, User


def _outing(pitcher, date, probability=None, outing_type=OutingType.GAME):
    outing = PitcherOuting.objects.create(
        pitcher=pitcher,
        outing_type=outing_type,
        date=date,
        pitch_count=85,
        avg_velocity="91.50",
        rest_days=5,
    )
    if probability is not None:
        PitcherRiskAssessment.objects.create(
            outing=outing,
            probability=Decimal(probability),
            model_name="logistic_regression",
        )
    return outing


class PitcherDetailApiTests(APITestCase):
    def setUp(self):
        team = Team.objects.create(name="Detail Team")
        self.manager = User.objects.create_user(
            username="detail_manager",
            password="test-password",
            role=Role.MANAGER,
            team=team,
        )
        self.pitcher = User.objects.create_user(
            username="detail_pitcher",
            password="test-password",
            role=Role.PITCHER,
            team=team,
            first_name="Sam",
            last_name="Starter",
        )
        self.other = User.objects.create_user(
            username="other_pitcher", password="test-password", role=Role.PITCHER
        )
        _outing(self.pitcher, "2026-10-20", "0.18")
        _outing(self.pitcher, "2026-10-27", "0.42")
        _outing(self.pitcher, "2026-11-01", None, OutingType.TRAINING)
        _outing(self.pitcher, "2026-11-03", "0.63")
        _outing(self.other, "2026-11-02", "0.90")

    def test_staff_gets_pitcher_identity_and_current_risk(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.get(f"/api/pitchers/{self.pitcher.id}/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["id"], self.pitcher.id)
        self.assertEqual(response.data["username"], "detail_pitcher")
        self.assertEqual(response.data["first_name"], "Sam")
        self.assertAlmostEqual(float(response.data["latest_risk_score"]), 0.63)
        self.assertEqual(response.data["latest_risk_date"], "2026-11-03")
        self.assertEqual(response.data["risk_level"], "high")

    def test_trend_data_is_only_this_pitchers_scored_outings(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.get("/api/outings/", {"pitcher": self.pitcher.id})

        self.assertEqual(response.status_code, 200)
        scored = sorted(
            (row["date"], float(row["risk_assessment"]["probability"]))
            for row in response.data
            if row["risk_assessment"]
        )
        self.assertEqual(
            scored,
            [("2026-10-20", 0.18), ("2026-10-27", 0.42), ("2026-11-03", 0.63)],
        )
        self.assertTrue(all(row["pitcher"] == self.pitcher.id for row in response.data))

    def test_staff_user_id_is_not_a_pitcher_detail(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.get(f"/api/pitchers/{self.manager.id}/")

        self.assertEqual(response.status_code, 404)

    def test_pitcher_cannot_open_detail(self):
        self.client.force_authenticate(user=self.pitcher)

        response = self.client.get(f"/api/pitchers/{self.pitcher.id}/")

        self.assertEqual(response.status_code, 403)
