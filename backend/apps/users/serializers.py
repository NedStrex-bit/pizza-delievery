from django.contrib.auth import authenticate
from rest_framework import serializers
from apps.users.models import User, Address


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ["id", "email", "phone", "password"]

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField()

    def validate(self, attrs):
        user = authenticate(email=attrs.get("email"), password=attrs.get("password"))
        if not user:
            raise serializers.ValidationError("Invalid credentials")
        if not user.is_active:
            raise serializers.ValidationError("User is inactive")
        attrs["user"] = user
        return attrs


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "phone", "role", "created_at"]


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            "id",
            "city",
            "street",
            "house",
            "apartment",
            "entrance",
            "floor",
            "comment",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class StaffUserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "role", "is_active", "created_at"]
        read_only_fields = ["id", "created_at"]


class StaffCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False, min_length=6)
    temp_password = serializers.CharField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "email", "role", "is_active", "password", "temp_password", "created_at"]
        read_only_fields = ["id", "created_at", "temp_password"]

    def validate_role(self, value):
        if value not in {User.Role.OPERATOR, User.Role.MANAGER, User.Role.COURIER, User.Role.ADMIN}:
            raise serializers.ValidationError("Role must be operator, manager, courier, or admin.")
        return value

    def create(self, validated_data):
        password = validated_data.pop("password", None)
        if not password:
            password = User.objects.make_random_password()
            self._temp_password = password
        user = User.objects.create_user(password=password, **validated_data)
        if user.role == User.Role.ADMIN:
            user.is_staff = True
            user.save(update_fields=["is_staff"])
        return user

    def to_representation(self, instance):
        data = super().to_representation(instance)
        temp_password = getattr(self, "_temp_password", None)
        if temp_password:
            data["temp_password"] = temp_password
        return data


class StaffUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["role", "is_active"]

    def validate_role(self, value):
        if value not in {User.Role.OPERATOR, User.Role.MANAGER, User.Role.COURIER, User.Role.ADMIN}:
            raise serializers.ValidationError("Role must be operator, manager, courier, or admin.")
        return value

    def update(self, instance, validated_data):
        role = validated_data.get("role", instance.role)
        instance.role = role
        if "is_active" in validated_data:
            instance.is_active = validated_data["is_active"]
        instance.is_staff = role == User.Role.ADMIN
        instance.save(update_fields=["role", "is_active", "is_staff"])
        return instance
