from google.oauth2.service_account import Credentials
from googleapiclient.discovery import build
from django.conf import settings

SCOPES = ["https://www.googleapis.com/auth/spreadsheets"]

def append_order_to_sheet(order):
    creds = Credentials.from_service_account_file(
        settings.GOOGLE_SERVICE_ACCOUNT_FILE,
        scopes=SCOPES,
    )

    service = build("sheets", "v4", credentials=creds)

    values = [[
        order.id,
        order.product.name,
        order.quantity,
        order.total_amount,
        order.full_name,
        order.phone,
        order.email,
        order.address,
        order.status,
        order.paid_at.isoformat() if order.paid_at else "",
    ]]

    body = {"values": values}

    service.spreadsheets().values().append(
        spreadsheetId=settings.GOOGLE_SHEET_ID,
        range="'Sheet1'!A1",
        valueInputOption="USER_ENTERED",
        body=body,
    ).execute()
