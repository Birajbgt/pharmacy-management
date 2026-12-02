from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User
@admin.register(User)
class CustomUserAdmin(UserAdmin):
    fieldsets = UserAdmin.fieldsets + (("Pharmacy access", {"fields": ("role", "branch")}),)
    add_fieldsets = UserAdmin.add_fieldsets + (("Pharmacy access", {"fields": ("role", "branch")}),)
