from django.db import models
from django.db.models import Q, F
from django.core.validators import MinValueValidator

class Inventory(models.Model):
    branch = models.ForeignKey("branches.Branch", on_delete=models.CASCADE, related_name="inventory")
    batch = models.ForeignKey("medicines.MedicineBatch", on_delete=models.PROTECT, related_name="inventory")
    quantity = models.PositiveIntegerField(default=0)
    updated_at = models.DateTimeField(auto_now=True)
    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["branch", "batch"], name="unique_branch_batch_inventory"),
            models.CheckConstraint(condition=Q(quantity__gte=0), name="inventory_quantity_nonnegative"),
        ]
    def __str__(self):
        return f"{self.branch} / {self.batch}: {self.quantity}"

class StockMovement(models.Model):
    class MovementType(models.TextChoices):
        IN = "IN", "Stock In"
        OUT = "OUT", "Stock Out"
        ADJUSTMENT = "ADJUSTMENT", "Adjustment"
    branch = models.ForeignKey("branches.Branch", on_delete=models.PROTECT)
    batch = models.ForeignKey("medicines.MedicineBatch", on_delete=models.PROTECT)
    movement_type = models.CharField(max_length=12, choices=MovementType.choices)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    reference = models.CharField(max_length=100, blank=True)
    note = models.TextField(blank=True)
    created_by = models.ForeignKey("accounts.User", on_delete=models.PROTECT)
    created_at = models.DateTimeField(auto_now_add=True)
