import uuid
from django.utils import timezone
from decouple import config
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from .webhooks import verify_paystack_signature, safe_json
from rest_framework.parsers import MultiPartParser, FormParser
from .models import Product, Order, ProductImage
from .serializers import ProductImageSerializer
from rest_framework.permissions import IsAdminUser
from services.google_sheets import append_order_to_sheet

from .models import Product, Order
from .serializers import (
    ProductSerializer,
    OrderCreateSerializer,
    OrderSerializer,
    AdminProductCreateSerializer,
)
from .paystack import initialize_transaction, verify_transaction

FRONTEND_BASE_URL = config("FRONTEND_BASE_URL")

class ProductListView(generics.ListAPIView):
    queryset = Product.objects.filter(is_active=True).order_by("-created_at")
    serializer_class = ProductSerializer

class ProductDetailView(generics.RetrieveAPIView):
    lookup_field = "slug"
    queryset = Product.objects.filter(is_active=True)
    serializer_class = ProductSerializer

class CreateOrderView(generics.CreateAPIView):
    serializer_class = OrderCreateSerializer

class PaymentInitializeView(APIView):
    def post(self, request):
        order_id = request.data.get("order_id")
        if not order_id:
            return Response({"detail": "order_id is required"}, status=400)

        order = Order.objects.select_related("product").filter(id=order_id).first()
        if not order:
            return Response({"detail": "Order not found"}, status=404)

        if order.status == Order.STATUS_PAID:
            return Response({"detail": "Order already paid"}, status=400)

        if not order.paystack_reference:
            order.paystack_reference = f"pre_{uuid.uuid4().hex}"
            order.save(update_fields=["paystack_reference"])

        callback_url = f"{FRONTEND_BASE_URL}/success?reference={order.paystack_reference}"
        amount_kobo = order.total_amount * 100  # NGN -> Kobo

        ps = initialize_transaction(
            email=order.email,
            amount_kobo=amount_kobo,
            reference=order.paystack_reference,
            callback_url=callback_url,
            metadata={
                "order_id": order.id,
                "product": order.product.name,
                "quantity": order.quantity,
            },
        )

        if not ps.get("status"):
            return Response({"detail": "Paystack init failed", "raw": ps}, status=400)

        return Response({
            "authorization_url": ps["data"]["authorization_url"],
            "reference": order.paystack_reference
        })

class PaymentVerifyView(APIView):
    def get(self, request):
        reference = request.query_params.get("reference")
        if not reference:
            return Response({"detail": "reference is required"}, status=400)

        order = Order.objects.select_related("product").filter(paystack_reference=reference).first()
        if not order:
            return Response({"detail": "Order not found"}, status=404)

        ps = verify_transaction(reference)
        if not ps.get("status"):
            order.status = Order.STATUS_FAILED
            order.save(update_fields=["status"])
            return Response({"detail": "Verification failed", "raw": ps}, status=400)

        data = ps.get("data", {})
        if data.get("status") == "success":
            if order.status != Order.STATUS_PAID:
                order.status = Order.STATUS_PAID
                order.paid_at = timezone.now()
                order.save(update_fields=["status", "paid_at"])
            return Response({"status": "success", "order": OrderSerializer(order).data})

        order.status = Order.STATUS_FAILED
        order.save(update_fields=["status"])
        return Response({"status": data.get("status", "failed"), "order": OrderSerializer(order).data}, status=400)

class AdminProductsListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsAdminUser]
    queryset = Product.objects.all().order_by("-created_at")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return AdminProductCreateSerializer
        return ProductSerializer

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        ctx["request"] = self.request
        return ctx



class AdminOrdersListView(generics.ListAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return Order.objects.select_related("product").order_by("-created_at")

    
class AdminUploadProductImagesView(APIView):
    permission_classes = [IsAdminUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, product_id: int):
        product = Product.objects.filter(id=product_id).first()
        if not product:
            return Response({"detail": "Product not found"}, status=404)

        files = request.FILES.getlist("images")
        if not files:
            return Response({"detail": "No images uploaded"}, status=400)

        created = []
        for f in files:
            img = ProductImage.objects.create(product=product, image=f)
            created.append(ProductImageSerializer(img, context={"request": request}).data)

        return Response({"images": created}, status=201)


class AdminProductDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsAdminUser]
    serializer_class = ProductSerializer
    queryset = Product.objects.all()

    def delete(self, request, *args, **kwargs):
        product = self.get_object()
        product.is_active = False
        product.save(update_fields=["is_active"])
        return Response({"ok": True, "detail": "Product deactivated"})


class AdminDeleteProductImageView(APIView):
    permission_classes = [IsAdminUser]

    def delete(self, request, image_id: int):
        img = ProductImage.objects.filter(id=image_id).first()
        if not img:
            return Response({"detail": "Image not found"}, status=404)

        # delete file too
        if img.image:
            img.image.delete(save=False)

        img.delete()
        return Response({"ok": True}, status=status.HTTP_200_OK)



class PaystackWebhookView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        # 1) Verify signature
        if not verify_paystack_signature(request):
            return Response({"detail": "Invalid signature"}, status=400)

        payload = safe_json(request.body)
        if not payload:
            return Response({"detail": "Invalid JSON"}, status=400)

        event = payload.get("event")
        data = payload.get("data", {})
        reference = data.get("reference")

        if event == "charge.success" and reference:
            order = Order.objects.select_related("product").filter(paystack_reference=reference).first()
            if order and order.status != Order.STATUS_PAID:
                order.status = Order.STATUS_PAID
                order.paid_at = timezone.now()
                order.save(update_fields=["status", "paid_at"])

                try:
                    append_order_to_sheet(order)
                    print(f"Order {order.id} synced to Google Sheet")
                except Exception as e:
                    print("Google Sheets error:", e)

        return Response({"ok": True}, status=200)
