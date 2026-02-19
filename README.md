# Preorder Store MVP (DRF + Next.js)

## What this is
A single-vendor preorder mini-store to convert WhatsApp/Telegram status traffic into:
Product page -> Checkout -> Paystack -> Order confirmation

## Run locally
### Backend
```bash
cd backend
python -m venv venv
# windows: venv\Scripts\activate
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python manage.py makemigrations
python manage.py migrate
python manage.py runserver 8000
```

### Frontend
```bash
cd frontend
npm install
cp .env.local.example .env.local
npm run dev
```

## Add products
Use the admin UI:
http://localhost:3000/admin?key=YOUR_ADMIN_KEY

Or use Django admin:
http://localhost:8000/admin/
