from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from branches.views import BranchViewSet
from medicines.views import MedicineBatchViewSet, MedicineViewSet
from inventory.views import InventoryViewSet, StockMovementViewSet
from sales.views import SaleViewSet

router = DefaultRouter()
router.register("branches", BranchViewSet, basename="branch")
router.register("medicines", MedicineViewSet, basename="medicine")
router.register("batches", MedicineBatchViewSet, basename="batch")
router.register("inventory", InventoryViewSet, basename="inventory")
router.register("stock-movements", StockMovementViewSet, basename="stock-movement")
router.register("sales", SaleViewSet, basename="sale")

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("accounts.urls")),
    path("api/token/", TokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("api/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/", include(router.urls)),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
]
