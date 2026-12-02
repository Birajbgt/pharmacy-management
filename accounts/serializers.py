from django.contrib.auth import get_user_model
from rest_framework import serializers
from branches.models import Branch

User = get_user_model()

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    class Meta:
        model = User
        fields = ("id", "username", "email", "password")
    def create(self, validated_data):
        return User.objects.create_user(**validated_data)

class UserSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    class Meta:
        model = User
        fields = ("id", "username", "email", "role", "branch", "branch_name")
        read_only_fields = ("role", "branch")

class UserManagementSerializer(serializers.ModelSerializer):
    branch_name = serializers.CharField(source="branch.name", read_only=True)
    class Meta:
        model = User
        fields = (
            "id", "username", "email", "first_name", "last_name",
            "role", "branch", "branch_name", "is_active",
        )
        read_only_fields = ("id", "username", "branch_name")

    def validate(self, attrs):
        user = self.instance
        request = self.context.get("request")
        if user and request and user.pk == request.user.pk:
            if attrs.get("role", user.role) != User.Role.SUPER_ADMIN:
                raise serializers.ValidationError(
                    {"role": "You cannot remove your own super admin role."}
                )
            if attrs.get("is_active", user.is_active) is False:
                raise serializers.ValidationError(
                    {"is_active": "You cannot deactivate your own account."}
                )
        return attrs
