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
