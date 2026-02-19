from django.urls import path
from .views import PaystackWebhookView
from .views import (
    ProductListView,
    ProductDetailView,
    CreateOrderView,
    PaymentInitializeView,
    PaymentVerifyView,
    AdminProductsListCreateView,
    AdminOrdersListView,
    AdminUploadProductImagesView,  
    AdminProductDetailView,
    AdminDeleteProductImageView,
)

urlpatterns = [
    path("products/", ProductListView.as_view()),
    path("products/<slug:slug>/", ProductDetailView.as_view()),
    path("orders/", CreateOrderView.as_view()),
    path("payments/initialize/", PaymentInitializeView.as_view()),
    path("payments/verify/", PaymentVerifyView.as_view()),
    path("admin/orders/", AdminOrdersListView.as_view()),
    path("webhooks/paystack/", PaystackWebhookView.as_view()),
    path("admin/products/", AdminProductsListCreateView.as_view()),
    path("admin/products/<int:product_id>/images/", AdminUploadProductImagesView.as_view()),    
    path("admin/products/<int:pk>/", AdminProductDetailView.as_view()),
    path("admin/images/<int:image_id>/", AdminDeleteProductImageView.as_view()),
]
