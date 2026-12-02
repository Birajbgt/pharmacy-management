from rest_framework import generics, permissions, viewsets
from .models import User
from .permissions import IsSuperAdmin
from .serializers import RegisterSerializer, UserManagementSerializer, UserSerializer

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]

class MeView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    def get_object(self):
        return self.request.user

class UserManagementViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related("branch").order_by("username")
    serializer_class = UserManagementSerializer
    permission_classes = [permissions.IsAuthenticated, IsSuperAdmin]
    http_method_names = ["get", "patch", "head", "options"]
