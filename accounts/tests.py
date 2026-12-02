from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from branches.models import Branch

User = get_user_model()


class UserManagementApiTests(APITestCase):
    def setUp(self):
        self.branch = Branch.objects.create(name="Central", address="Kathmandu")
        self.admin = User.objects.create_user(
            username="root", password="test-password", role=User.Role.SUPER_ADMIN
        )
        self.staff = User.objects.create_user(
            username="cashier", password="test-password",
            role=User.Role.STAFF, branch=self.branch,
        )

    def test_super_admin_can_list_users_and_update_role(self):
        self.client.force_authenticate(self.admin)

        response = self.client.get("/api/auth/users/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.data), 2)

        response = self.client.patch(
            f"/api/auth/users/{self.staff.pk}/",
            {"role": User.Role.BRANCH_ADMIN, "branch": self.branch.pk},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.staff.refresh_from_db()
        self.assertEqual(self.staff.role, User.Role.BRANCH_ADMIN)

    def test_non_super_admin_cannot_list_or_manage_users(self):
        self.client.force_authenticate(self.staff)
        response = self.client.get("/api/auth/users/")
        self.assertEqual(response.status_code, 403)

    def test_super_admin_cannot_remove_own_role(self):
        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            f"/api/auth/users/{self.admin.pk}/",
            {"role": User.Role.STAFF},
            format="json",
        )
        self.assertEqual(response.status_code, 400)
        self.admin.refresh_from_db()
        self.assertEqual(self.admin.role, User.Role.SUPER_ADMIN)


class LoginApiTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="login-user",
            password="secure-test-password",
            role=User.Role.STAFF,
        )

    def test_login_returns_access_and_refresh_tokens(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "login-user", "password": "secure-test-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)

    def test_login_rejects_invalid_password(self):
        response = self.client.post(
            "/api/auth/login/",
            {"username": "login-user", "password": "incorrect-password"},
            format="json",
        )

        self.assertEqual(response.status_code, 401)
