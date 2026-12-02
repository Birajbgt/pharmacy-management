from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from accounts.permissions import IsBranchAdminOrSuperAdmin
from .models import Medicine
from .serializers import MedicineSerializer

class MedicineViewSet(viewsets.ModelViewSet):
    queryset = Medicine.objects.filter(is_active=True).order_by("name")
    serializer_class = MedicineSerializer
    permission_classes = [IsAuthenticated, IsBranchAdminOrSuperAdmin]
