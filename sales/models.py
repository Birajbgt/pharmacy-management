from django.db import models
from django.core.validators import MinValueValidator
from django.db.models import Q

class Sale(models.Model):
    branch = models.ForeignKey("branches.Branch", on_delete=models.PROTECT, related_name="sales")
    sold_by = models.ForeignKey("accounts.User", on_delete=models.PROTECT)
    invoice_number = models.CharField(max_length=40, unique=True)
    subtotal = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    total = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return self.invoice_number

class SaleItem(models.Model):
    sale = models.ForeignKey(Sale, on_delete=models.CASCADE, related_name="items")
    batch = models.ForeignKey("medicines.MedicineBatch", on_delete=models.PROTECT)
    quantity = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    line_total = models.DecimalField(max_digits=12, decimal_places=2)
    class Meta:
        constraints = [models.CheckConstraint(condition=Q(quantity__gt=0), name="sale_item_quantity_positive")]
