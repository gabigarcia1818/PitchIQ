from rest_framework.test import APITestCase

from api.alerts import maybe_create_high_risk_alert
from api.models import HighRiskAlert, Role, Team, User
from api.test_high_risk_alerts import _make_assessment


class AcknowledgeAlertTests(APITestCase):
    def setUp(self):
        team = Team.objects.create(name="Ack Team")
        self.manager = User.objects.create_user(
            username="ack_manager",
            password="test-password",
            role=Role.MANAGER,
            team=team,
        )
        self.other_manager = User.objects.create_user(
            username="ack_manager_two",
            password="test-password",
            role=Role.MANAGER,
            team=team,
        )
        self.pitcher = User.objects.create_user(
            username="ack_pitcher",
            password="test-password",
            role=Role.PITCHER,
            team=team,
        )
        _outing, assessment = _make_assessment(self.pitcher, "2026-11-20", "0.77")
        self.alert = maybe_create_high_risk_alert(assessment)

    def _ack_url(self):
        return f"/api/high-risk-alerts/{self.alert.id}/acknowledge/"

    def test_new_alert_is_not_acknowledged(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.get("/api/high-risk-alerts/")

        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.data[0]["acknowledged"])
        self.assertIsNone(response.data[0]["acknowledged_at"])
        self.assertIsNone(response.data[0]["acknowledged_by_username"])

    def test_staff_can_acknowledge_and_it_is_saved(self):
        self.client.force_authenticate(user=self.manager)

        response = self.client.post(self._ack_url())

        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data["acknowledged"])
        self.assertEqual(response.data["acknowledged_by_username"], "ack_manager")

        self.alert.refresh_from_db()
        self.assertIsNotNone(self.alert.acknowledged_at)
        self.assertEqual(self.alert.acknowledged_by, self.manager)

        listing = self.client.get("/api/high-risk-alerts/")
        self.assertTrue(listing.data[0]["acknowledged"])

    def test_acknowledging_twice_keeps_the_first_reviewer(self):
        self.client.force_authenticate(user=self.manager)
        self.client.post(self._ack_url())
        self.alert.refresh_from_db()
        first_time = self.alert.acknowledged_at

        self.client.force_authenticate(user=self.other_manager)
        response = self.client.post(self._ack_url())

        self.assertEqual(response.status_code, 200)
        self.alert.refresh_from_db()
        self.assertEqual(self.alert.acknowledged_by, self.manager)
        self.assertEqual(self.alert.acknowledged_at, first_time)

    def test_pitcher_cannot_acknowledge(self):
        self.client.force_authenticate(user=self.pitcher)

        response = self.client.post(self._ack_url())

        self.assertEqual(response.status_code, 403)
        self.assertIsNone(HighRiskAlert.objects.get(pk=self.alert.pk).acknowledged_at)
