from django.db import models
from django.utils import timezone
from django.utils.text import slugify

class Product(models.Model):
    name = models.CharField(max_length=200)
    slug = models.SlugField(max_length=220, unique=True, blank=True)
    price = models.PositiveIntegerField(help_text="Price in Naira")
    description = models.TextField(blank=True)

    preorder_close_at = models.DateTimeField(null=True, blank=True)
    expected_delivery = models.CharField(max_length=200, blank=True)

    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.slug:
            base = slugify(self.name)
            slug = base
            i = 1
            while Product.objects.filter(slug=slug).exists():
                i += 1
                slug = f"{base}-{i}"
            self.slug = slug
        super().save(*args, **kwargs)

    @property
    def is_preorder_open(self) -> bool:
        if not self.is_active:
            return False
        if self.preorder_close_at and timezone.now() > self.preorder_close_at:
            return False
        return True

    def __str__(self):
        return self.name

class ProductImage(models.Model):
    product = models.ForeignKey(Product, related_name="images", on_delete=models.CASCADE)
    image = models.ImageField(
        upload_to="products/",
        default="products/default.jpg"
    )

    def __str__(self):
        return f"Image for {self.product.name}"

class Order(models.Model):
    STATUS_PENDING = "PENDING"
    STATUS_PAID = "PAID"
    STATUS_FAILED = "FAILED"

    STATUS_CHOICES = [
        (STATUS_PENDING, "Pending"),
        (STATUS_PAID, "Paid"),
        (STATUS_FAILED, "Failed"),
    ]

    product = models.ForeignKey(Product, on_delete=models.PROTECT, related_name="orders")
    quantity = models.PositiveIntegerField(default=1)

    full_name = models.CharField(max_length=150)
    phone = models.CharField(max_length=30)
    email = models.EmailField()
    address = models.TextField()

    total_amount = models.PositiveIntegerField(help_text="Total in Naira", default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default=STATUS_PENDING)

    paystack_reference = models.CharField(max_length=80, blank=True, db_index=True)
    paid_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def recalc_total(self):
        self.total_amount = self.product.price * self.quantity

    def __str__(self):
        return f"Order #{self.id} - {self.product.name} ({self.status})"
