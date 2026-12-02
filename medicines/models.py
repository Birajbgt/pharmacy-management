from django.db import models
from django.core.validators import MinValueValidator

class Medicine(models.Model):
    name = models.CharField(max_length=180, unique=True)
    category = models.CharField(max_length=100)
    description = models.TextField(blank=True)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    def __str__(self):
        return self.name

class MedicineBatch(models.Model):
    medicine = models.ForeignKey(Medicine, on_delete=models.PROTECT, related_name="batches")
    batch_number = models.CharField(max_length=100)
    expiry_date = models.DateField()
    purchase_price = models.DecimalField(max_digits=10, decimal_places=2, validators=[MinValueValidator(0)])
    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["medicine", "batch_number"], name="unique_medicine_batch")
        ]
    def __str__(self):
        return f"{self.medicine.name} - {self.batch_number}"
