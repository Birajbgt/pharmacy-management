from django.db import transaction
from django.core.exceptions import ValidationError
from .models import Inventory, StockMovement

@transaction.atomic
def add_stock(*, branch, batch, quantity, user, note=""):
    if quantity <= 0:
        raise ValidationError("Quantity must be greater than zero.")
    inventory, _ = Inventory.objects.select_for_update().get_or_create(
        branch=branch, batch=batch, defaults={"quantity": 0}
    )
    inventory.quantity += quantity
    inventory.save(update_fields=["quantity", "updated_at"])
    StockMovement.objects.create(
        branch=branch, batch=batch, movement_type="IN",
        quantity=quantity, created_by=user, note=note
    )
    return inventory
