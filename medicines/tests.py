from datetime import date, timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase
from branches.models import Branch
from .models import Medicine, MedicineBatch

User = get_user_model()


class MedicineBatchApiTests(APITestCase):
    def setUp(self):
        self.branch = Branch.objects.create(name="Central", address="Kathmandu")
        self.admin = User.objects.create_user(
            username="branch-admin", password="test-password",
            role=User.Role.BRANCH_ADMIN, branch=self.branch,
        )
        self.staff = User.objects.create_user(
            username="cashier", password="test-password",
            role=User.Role.STAFF, branch=self.branch,
        )
        self.medicine = Medicine.objects.create(
            name="Paracetamol", category="Pain relief",
            unit_price=Decimal("10.00"),
        )

    def test_branch_admin_can_create_a_medicine_batch(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            "/api/batches/",
            {
                "medicine": self.medicine.pk,
                "batch_number": "PCM-001",
                "expiry_date": (date.today() + timedelta(days=300)).isoformat(),
                "purchase_price": "5.00",
            },
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertTrue(
            MedicineBatch.objects.filter(medicine=self.medicine, batch_number="PCM-001").exists()
        )

    def test_staff_cannot_manage_medicine_batches(self):
        self.client.force_authenticate(self.staff)
        response = self.client.get("/api/batches/")
        self.assertEqual(response.status_code, 403)
