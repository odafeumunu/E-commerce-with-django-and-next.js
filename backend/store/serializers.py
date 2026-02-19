from rest_framework import serializers
from .models import Product, ProductImage, Order

class ProductImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ["id", "image_url"]

    def get_image_url(self, obj):
        request = self.context.get("request")
        if not obj.image:
            return ""
        # Build absolute URL so Next.js can render it
        if request:
            return request.build_absolute_uri(obj.image.url)
        return obj.image.url


class ProductSerializer(serializers.ModelSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    is_preorder_open = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id", "name", "slug", "price", "description",
            "preorder_close_at", "expected_delivery", "is_active",
            "is_preorder_open", "images", "created_at",
        ]

class OrderCreateSerializer(serializers.ModelSerializer):
    product_slug = serializers.SlugField(write_only=True)

    class Meta:
        model = Order
        fields = ["id", "product_slug", "quantity", "full_name", "phone", "email", "address"]
        read_only_fields = ["id"]

    def validate_quantity(self, value):
        if value < 1 or value > 20:
            raise serializers.ValidationError("Quantity must be between 1 and 20.")
        return value

    def create(self, validated_data):
        slug = validated_data.pop("product_slug")
        product = Product.objects.filter(slug=slug, is_active=True).first()
        if not product:
            raise serializers.ValidationError({"product_slug": "Invalid product."})
        if not product.is_preorder_open:
            raise serializers.ValidationError({"product_slug": "Preorder closed."})

        order = Order(product=product, **validated_data)
        order.recalc_total()
        order.save()
        return order

class OrderSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    class Meta:
        model = Order
        fields = [
            "id", "product", "quantity", "full_name", "phone", "email", "address",
            "total_amount", "status", "paystack_reference", "paid_at", "created_at",
        ]

class AdminProductCreateSerializer(serializers.ModelSerializer):
    image_urls = serializers.ListField(
        child=serializers.URLField(),
        required=False,
        allow_empty=True,
        write_only=True,
    )

    class Meta:
        model = Product
        fields = [
            "id", "name", "price", "description",
            "preorder_close_at", "expected_delivery", "is_active",
            "image_urls",
        ]

    def create(self, validated_data):
        image_urls = validated_data.pop("image_urls", [])
        product = Product.objects.create(**validated_data)
        for url in image_urls:
            ProductImage.objects.create(product=product, image_url=url)
        return product
