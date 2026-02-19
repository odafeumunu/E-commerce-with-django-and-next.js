from django.contrib import admin
from .models import Product, ProductImage, Order

class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "price", "is_active", "preorder_close_at", "created_at")
    prepopulated_fields = {"slug": ("name",)}
    inlines = [ProductImageInline]

@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "product", "quantity", "total_amount", "status", "created_at")
    search_fields = ("email", "phone", "paystack_reference")
