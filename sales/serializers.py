from rest_framework import serializers
from .models import Sale, SaleItem

class SaleItemReadSerializer(serializers.ModelSerializer):
    medicine = serializers.CharField(source="batch.medicine.name", read_only=True)
    batch_number = serializers.CharField(source="batch.batch_number", read_only=True)
    class Meta:
        model = SaleItem
        fields = ("id", "medicine", "batch", "batch_number", "quantity", "unit_price", "line_total")

class SaleSerializer(serializers.ModelSerializer):
    items = SaleItemReadSerializer(many=True, read_only=True)
    class Meta:
        model = Sale
        fields = ("id", "invoice_number", "branch", "sold_by", "subtotal", "total", "created_at", "items")
