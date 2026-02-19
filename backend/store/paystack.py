import requests
from decouple import config

PAYSTACK_SECRET_KEY = config("PAYSTACK_SECRET_KEY", default="")
BASE_URL = "https://api.paystack.co"

def initialize_transaction(email: str, amount_kobo: int, reference: str, callback_url: str, metadata: dict):
    url = f"{BASE_URL}/transaction/initialize"
    headers = {"Authorization": f"Bearer {PAYSTACK_SECRET_KEY}"}
    payload = {
        "email": email,
        "amount": amount_kobo,
        "reference": reference,
        "callback_url": callback_url,
        "metadata": metadata,
    }
    r = requests.post(url, json=payload, headers=headers, timeout=30)
    r.raise_for_status()
    return r.json()

def verify_transaction(reference: str):
    url = f"{BASE_URL}/transaction/verify/{reference}"
    headers = {"Authorization": f"Bearer {PAYSTACK_SECRET_KEY}"}
    r = requests.get(url, headers=headers, timeout=30)
    r.raise_for_status()
    return r.json()
