from rest_framework.test import APITestCase

from api.models import Role, User

REGISTER = "/api/auth/register/"


class SignupRoleTests(APITestCase):
    def register(self, username, **extra):
        payload = {"username": username, "email": f"{username}@example.com", "password": "Str0ng-pass-123"}
        payload.update(extra)
        return self.client.post(REGISTER, payload, format="json")

    def test_signup_as_pitcher(self):
        res = self.register("pitcher1", role="pitcher")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["role"], Role.PITCHER)
        self.assertEqual(User.objects.get(username="pitcher1").role, Role.PITCHER)

    def test_signup_as_manager(self):
        res = self.register("manager1", role="manager")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.data["role"], Role.MANAGER)
        self.assertEqual(User.objects.get(username="manager1").role, Role.MANAGER)

    def test_role_defaults_to_pitcher_when_missing(self):
        res = self.register("norole")
        self.assertEqual(res.status_code, 201)
        self.assertEqual(User.objects.get(username="norole").role, Role.PITCHER)

    def test_cannot_sign_up_as_admin(self):
        res = self.register("sneaky", role="admin")
        self.assertEqual(res.status_code, 400)
        self.assertIn("role", res.data)
        self.assertFalse(User.objects.filter(username="sneaky").exists())

    def test_unknown_role_is_rejected(self):
        res = self.register("coach1", role="coach")
        self.assertEqual(res.status_code, 400)
        self.assertIn("role", res.data)
        self.assertFalse(User.objects.filter(username="coach1").exists())

    def test_password_is_not_returned(self):
        res = self.register("pitcher2", role="pitcher")
        self.assertEqual(res.status_code, 201)
        self.assertNotIn("password", res.data)
