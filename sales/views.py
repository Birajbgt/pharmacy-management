from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.core.exceptions import ValidationError
from branches.models import Branch
from .models import Sale
from .serializers import SaleSerializer
from .services import create_sale

class SaleViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = SaleSerializer
    permission_classes = [IsAuthenticated]
    def get_queryset(self):
        qs = Sale.objects.select_related("branch", "sold_by").prefetch_related("items__batch__medicine")
        if self.request.user.role == "SUPER_ADMIN":
            return qs
        if self.request.user.branch_id:
            return qs.filter(branch_id=self.request.user.branch_id)
        return qs.none()

    @action(detail=False, methods=["post"], url_path="checkout")
    def checkout(self, request):
        branch_id = request.data.get("branch")
        branch = get_object_or_404(Branch, pk=branch_id)
        if request.user.role != "SUPER_ADMIN" and request.user.branch_id != branch.id:
            return Response({"detail": "You cannot sell for this branch."}, status=403)
        try:
            sale = create_sale(branch=branch, user=request.user, items=request.data.get("items", []))
        except (ValidationError, ValueError, TypeError) as exc:
            return Response({"detail": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            # Unexpected errors are deliberately not exposed in production.
            return Response({"detail": "Unable to complete sale."}, status=400)
        return Response(SaleSerializer(sale).data, status=status.HTTP_201_CREATED)
