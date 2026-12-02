from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from accounts.permissions import IsBranchAdminOrSuperAdmin
from branches.models import Branch
from medicines.models import MedicineBatch
from .models import Inventory, StockMovement
from .serializers import InventorySerializer, StockMovementSerializer
from .services import add_stock

def allowed_branch_ids(user):
    if user.role == "SUPER_ADMIN":
        return Branch.objects.values_list("id", flat=True)
    return [user.branch_id] if user.branch_id else []

class InventoryViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = InventorySerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        return Inventory.objects.filter(branch_id__in=allowed_branch_ids(self.request.user)).select_related("branch", "batch__medicine")
    @action(detail=False, methods=["post"], permission_classes=[IsAuthenticated, IsBranchAdminOrSuperAdmin])
    def add_stock(self, request):
        branch = get_object_or_404(Branch, pk=request.data.get("branch"))
        batch = get_object_or_404(MedicineBatch, pk=request.data.get("batch"))
        if request.user.role != "SUPER_ADMIN" and request.user.branch_id != branch.id:
            return Response({"detail": "You cannot modify another branch."}, status=403)
        try:
            item = add_stock(branch=branch, batch=batch, quantity=int(request.data.get("quantity", 0)),
                             user=request.user, note=request.data.get("note", ""))
        except Exception as exc:
            return Response({"detail": str(exc)}, status=400)
        return Response(InventorySerializer(item).data, status=status.HTTP_200_OK)

class StockMovementViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = StockMovementSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        return StockMovement.objects.filter(branch_id__in=allowed_branch_ids(self.request.user)).select_related("branch", "batch")
