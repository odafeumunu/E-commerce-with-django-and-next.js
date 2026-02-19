# Backend (Django REST Framework)

## Setup
```bash
python -m venv venv
# windows: venv\Scripts\activate
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env

python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser  # optional
python manage.py runserver 8000
```

API base: http://localhost:8000/api/
