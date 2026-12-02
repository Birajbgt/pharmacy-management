from rest_framework import serializers
from .models import Medicine, MedicineBatch

class MedicineSerializer(serializers.ModelSerializer):
    class Meta:
        model = Medicine
        fields = "__all__"
        read_only_fields = ("id", "created_at")

class MedicineBatchSerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(source="medicine.name", read_only=True)
    class Meta:
        model = MedicineBatch
        fields = ("id", "medicine", "medicine_name", "batch_number", "expiry_date", "purchase_price")
