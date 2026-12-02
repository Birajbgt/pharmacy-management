from rest_framework.permissions import BasePermission
class BranchWritePermission(BasePermission):
    def has_permission(self, request, view):
        return request.user.role == "SUPER_ADMIN" or (
            request.user.role == "BRANCH_ADMIN" and request.method in ("GET", "HEAD", "OPTIONS")
        )
