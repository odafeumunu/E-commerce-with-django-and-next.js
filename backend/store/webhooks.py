import hashlib
import hmac
import json
from decouple import config

PAYSTACK_SECRET_KEY = config("PAYSTACK_SECRET_KEY", default="")

def verify_paystack_signature(request) -> bool:
    """
    Paystack sends x-paystack-signature: HMAC_SHA512(body, secret_key)
    """
    signature = request.headers.get("x-paystack-signature")
    if not signature:
        return False

    computed = hmac.new(
        key=PAYSTACK_SECRET_KEY.encode("utf-8"),
        msg=request.body,
        digestmod=hashlib.sha512
    ).hexdigest()

    return hmac.compare_digest(computed, signature)

def safe_json(body: bytes):
    try:
        return json.loads(body.decode("utf-8"))
    except Exception:
        return None
