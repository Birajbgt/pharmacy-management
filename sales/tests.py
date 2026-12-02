from datetime import date, timedelta
from decimal import Decimal
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError
from branches.models import Branch
from medicines.models import Medicine, MedicineBatch
from inventory.models import Inventory, StockMovement
from .services import create_sale

User = get_user_model()

class SaleServiceTests(TestCase):
    def setUp(self):
        self.branch = Branch.objects.create(name="Central", address="Kathmandu")
        self.user = User.objects.create_user(
            username="cashier", password="StrongPass123", role="STAFF", branch=self.branch
        )
        self.medicine = Medicine.objects.create(
            name="Paracetamol", category="Pain relief", unit_price=Decimal("10.00")
        )
        self.batch = MedicineBatch.objects.create(
            medicine=self.medicine, batch_number="PCM-001",
            expiry_date=date.today() + timedelta(days=300),
            purchase_price=Decimal("5.00")
        )
        self.inventory = Inventory.objects.create(
            branch=self.branch, batch=self.batch, quantity=5
        )

    def test_sale_deducts_stock_and_creates_audit_movement(self):
        sale = create_sale(
            branch=self.branch, user=self.user,
            items=[{"batch": self.batch.id, "quantity": 2}]
        )
        self.inventory.refresh_from_db()
        self.assertEqual(self.inventory.quantity, 3)
        self.assertEqual(sale.total, Decimal("20.00"))
        self.assertEqual(StockMovement.objects.filter(reference=sale.invoice_number).count(), 1)

    def test_insufficient_stock_rolls_back_sale(self):
        with self.assertRaises(ValidationError):
            create_sale(
                branch=self.branch, user=self.user,
                items=[{"batch": self.batch.id, "quantity": 99}]
            )
        self.inventory.refresh_from_db()
        self.assertEqual(self.inventory.quantity, 5)
        from .models import Sale
        self.assertEqual(Sale.objects.count(), 0)
