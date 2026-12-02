from decimal import Decimal
from uuid import uuid4
from django.db import transaction
from django.core.exceptions import ValidationError
from django.utils import timezone
from medicines.models import MedicineBatch
from inventory.models import Inventory, StockMovement
from .models import Sale, SaleItem

@transaction.atomic
def create_sale(*, branch, user, items):
    if not items:
        raise ValidationError("At least one item is required.")
    sale = Sale.objects.create(
        branch=branch, sold_by=user,
        invoice_number=f"INV-{timezone.now():%Y%m%d}-{uuid4().hex[:8].upper()}"
    )
    subtotal = Decimal("0.00")
    for line in items:
        batch_id = line.get("batch")
        qty = int(line.get("quantity", 0))
        if qty <= 0:
            raise ValidationError("Each quantity must be greater than zero.")
        batch = MedicineBatch.objects.select_related("medicine").get(pk=batch_id)
        inv = Inventory.objects.select_for_update().filter(branch=branch, batch=batch).first()
        if inv is None or inv.quantity < qty:
            raise ValidationError(f"Insufficient stock for {batch.medicine.name}.")
        if batch.expiry_date < timezone.localdate():
            raise ValidationError(f"Batch {batch.batch_number} has expired.")
        inv.quantity -= qty
        inv.save(update_fields=["quantity", "updated_at"])
        price = batch.medicine.unit_price
        line_total = price * qty
        SaleItem.objects.create(
            sale=sale, batch=batch, quantity=qty,
            unit_price=price, line_total=line_total
        )
        StockMovement.objects.create(
            branch=branch, batch=batch, movement_type="OUT",
            quantity=qty, reference=sale.invoice_number,
            created_by=user, note="Sale deduction"
        )
        subtotal += line_total
    sale.subtotal = subtotal
    sale.total = subtotal
    sale.save(update_fields=["subtotal", "total"])
    return sale
