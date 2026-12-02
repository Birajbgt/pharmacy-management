from rest_framework import serializers
from .models import Inventory, StockMovement

class InventorySerializer(serializers.ModelSerializer):
    medicine_name = serializers.CharField(source="batch.medicine.name", read_only=True)
    batch_number = serializers.CharField(source="batch.batch_number", read_only=True)
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    class Meta:
        model = Inventory
        fields = ("id", "branch", "branch_name", "batch", "batch_number", "medicine_name", "quantity", "updated_at")
        read_only_fields = ("id", "updated_at")

class StockMovementSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    batch_number = serializers.CharField(source="batch.batch_number", read_only=True)
    class Meta:
        model = StockMovement
        fields = (
            "id", "branch", "branch_name", "batch", "batch_number",
            "movement_type", "quantity", "reference", "note", "created_by", "created_at",
        )
        read_only_fields = ("id", "created_by", "created_at")
