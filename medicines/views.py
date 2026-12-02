from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from accounts.permissions import IsBranchAdminOrSuperAdmin
from .models import Medicine, MedicineBatch
from .serializers import MedicineBatchSerializer, MedicineSerializer

class MedicineViewSet(viewsets.ModelViewSet):
    queryset = Medicine.objects.filter(is_active=True).order_by("name")
    serializer_class = MedicineSerializer
    permission_classes = [IsAuthenticated, IsBranchAdminOrSuperAdmin]

class MedicineBatchViewSet(viewsets.ModelViewSet):
    queryset = MedicineBatch.objects.select_related("medicine").order_by("medicine__name", "batch_number")
    serializer_class = MedicineBatchSerializer
    permission_classes = [IsAuthenticated, IsBranchAdminOrSuperAdmin]
