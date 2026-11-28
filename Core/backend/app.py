import hmac
import os
import json
from datetime import datetime, timezone
from typing import Any

import gspread
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google.oauth2.service_account import Credentials

SPREADSHEET_ID = os.getenv("SPREADSHEET_ID", "1t8CTk9tdC0oOmhiBqREZkb-4aUApHhuuj-Z2g8wMaTw")
PRODUCTS_SHEET = os.getenv("PRODUCTS_SHEET", "Products")
ORDERS_SHEET = os.getenv("ORDERS_SHEET", "Orders")
# Orders hold customer PII, so they must live in a private spreadsheet, never the public catalogue one.
ORDERS_SPREADSHEET_ID = os.getenv("ORDERS_SPREADSHEET_ID", "")
ADMIN_API_KEY = os.getenv("ADMIN_API_KEY", "")
PRIVATE_PRODUCT_FIELDS = {"cost_price"}

PRODUCT_HEADERS = [
    "product_code", "product_name", "cost_price", "selling_price", "id", "category",
    "subcategory", "product_type", "price", "currency", "short_description",
    "image_url_1", "image_url_2", "image_url_3", "image_url_4", "video_url_1",
    "video_url_2", "availability", "featured", "whatsapp_message", "sort_order",
]

ORDER_HEADERS = [
    "order_reference", "customer_name", "customer_phone", "delivery_flat", "delivery_street",
    "delivery_city", "delivery_state", "delivery_country", "delivery_pincode", "delivery_address",
    "order_notes", "items", "order_total", "status", "created_at", "payment_status",
    "payment_method", "payment_reference", "payment_date", "delivery_status", "delivery_note",
    "payment_note",
]

app = FastAPI(title="Maa Fashions Backend", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:8080", "https://fashions.maaworld.in"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def get_spreadsheet(spreadsheet_id: str):
    credentials_file = os.getenv("GOOGLE_APPLICATION_CREDENTIALS")
    if not credentials_file:
        raise RuntimeError("GOOGLE_APPLICATION_CREDENTIALS is not configured")

    scopes = [
        "https://www.googleapis.com/auth/spreadsheets",
        "https://www.googleapis.com/auth/drive",
    ]
    credentials = Credentials.from_service_account_file(credentials_file, scopes=scopes)
    return gspread.authorize(credentials).open_by_key(spreadsheet_id)


def get_worksheet(name: str, headers: list[str], spreadsheet_id: str = SPREADSHEET_ID):
    spreadsheet = get_spreadsheet(spreadsheet_id)
    try:
        sheet = spreadsheet.worksheet(name)
    except gspread.WorksheetNotFound:
        sheet = spreadsheet.add_worksheet(title=name, rows=1000, cols=len(headers))

    if sheet.row_count:
        existing = sheet.row_values(1)
        if not existing:
            sheet.insert_row(headers, 1)
    return sheet


def require_admin(x_admin_key: str | None = Header(default=None)):
    if not ADMIN_API_KEY:
        raise HTTPException(status_code=503, detail="Backend admin key is not configured")
    if not x_admin_key or not hmac.compare_digest(x_admin_key.encode(), ADMIN_API_KEY.encode()):
        raise HTTPException(status_code=401, detail="Unauthorized")


def get_orders_worksheet():
    if not ORDERS_SPREADSHEET_ID:
        raise HTTPException(status_code=503, detail="ORDERS_SPREADSHEET_ID is not configured")
    return get_worksheet(ORDERS_SHEET, ORDER_HEADERS, ORDERS_SPREADSHEET_ID)


def records_to_list(sheet):
    if sheet.row_count < 2:
        return []
    records = sheet.get_all_records(expected_headers=None)
    return records


def public_product(record: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in record.items() if key not in PRIVATE_PRODUCT_FIELDS}


@app.get("/api/health")
def health():
    return {"ok": True, "service": "maa-fashions-backend"}


@app.get("/api/products")
def list_products():
    try:
        sheet = get_worksheet(PRODUCTS_SHEET, PRODUCT_HEADERS)
        return {"ok": True, "products": [public_product(record) for record in records_to_list(sheet)]}
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.get("/api/admin/products")
def list_admin_products(x_admin_key: str | None = Header(default=None)):
    require_admin(x_admin_key)
    try:
        sheet = get_worksheet(PRODUCTS_SHEET, PRODUCT_HEADERS)
        return {"ok": True, "products": records_to_list(sheet)}
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/products")
def save_product(payload: dict[str, Any], x_admin_key: str | None = Header(default=None)):
    require_admin(x_admin_key)
    try:
        product = payload
        code = product.get("product_code") or product.get("id")
        name = product.get("product_name")
        if not code or not name:
            raise HTTPException(status_code=422, detail="Product code and name are required")

        product["product_code"] = code
        product["id"] = product.get("id") or code
        if not product.get("selling_price") and product.get("price"):
            product["selling_price"] = product["price"]
        if not product.get("price") and product.get("selling_price"):
            product["price"] = product["selling_price"]

        sheet = get_worksheet(PRODUCTS_SHEET, PRODUCT_HEADERS)
        records = records_to_list(sheet)
        row_number = None
        for index, record in enumerate(records, start=2):
            if str(record.get("product_code") or "").strip() == str(code).strip() or str(record.get("id") or "").strip() == str(code).strip():
                row_number = index
                break

        row = [product.get(header, "") for header in PRODUCT_HEADERS]
        if row_number:
            sheet.update(f"A{row_number}", [row])
        else:
            sheet.append_row(row)

        return {"ok": True, "products": records_to_list(sheet)}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.delete("/api/products/{product_code}")
def delete_product(product_code: str, x_admin_key: str | None = Header(default=None)):
    require_admin(x_admin_key)
    try:
        sheet = get_worksheet(PRODUCTS_SHEET, PRODUCT_HEADERS)
        records = records_to_list(sheet)
        for index, record in enumerate(records, start=2):
            code = str(record.get("product_code") or record.get("id") or "").strip()
            if code == product_code:
                sheet.delete_rows(index)
                return {"ok": True, "products": records_to_list(sheet)}
        raise HTTPException(status_code=404, detail="Product not found")
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/orders")
def create_order(payload: dict[str, Any]):
    try:
        order = payload
        required = ["order_reference", "customer_name", "customer_phone", "delivery_address"]
        missing = [field for field in required if not order.get(field)]
        if missing:
            raise HTTPException(status_code=422, detail=f"Missing fields: {', '.join(missing)}")

        order.setdefault("status", "New Order")
        order.setdefault("payment_status", "Payment Pending")
        order.setdefault("delivery_status", "Pending")
        order.setdefault("created_at", datetime.now(timezone.utc).isoformat())
        if isinstance(order.get("items"), (dict, list)):
            order["items"] = json.dumps(order["items"], ensure_ascii=False)

        sheet = get_orders_worksheet()
        row = [order.get(header, "") for header in ORDER_HEADERS]
        sheet.append_row(row)
        return {"ok": True, "recorded": True, "order_reference": order["order_reference"]}
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.patch("/api/orders/{order_reference}")
def update_order(order_reference: str, payload: dict[str, Any], x_admin_key: str | None = Header(default=None)):
    require_admin(x_admin_key)
    try:
        sheet = get_orders_worksheet()
        records = records_to_list(sheet)
        for index, record in enumerate(records, start=2):
            if str(record.get("order_reference") or "").strip() == order_reference:
                for header, value in payload.items():
                    if header in ORDER_HEADERS:
                        column = ORDER_HEADERS.index(header) + 1
                        sheet.update_cell(index, column, value)
                return {"ok": True, "order_reference": order_reference}
        raise HTTPException(status_code=404, detail="Order not found")
    except HTTPException:
        raise
    except Exception as error:
        raise HTTPException(status_code=500, detail=str(error))


@app.post("/api/products/import")
def import_products(payload: dict[str, Any], x_admin_key: str | None = Header(default=None)):
    require_admin(x_admin_key)
    products = payload.get("products")
    if not isinstance(products, list):
        raise HTTPException(status_code=422, detail="Products list is required")

    sheet = get_worksheet(PRODUCTS_SHEET, PRODUCT_HEADERS)
    existing = records_to_list(sheet)

    for product in products:
        code = product.get("product_code") or product.get("id")
        if not code:
            continue
        product["product_code"] = code
        product["id"] = product.get("id") or code
        if not product.get("selling_price") and product.get("price"):
            product["selling_price"] = product["price"]
        if not product.get("price") and product.get("selling_price"):
            product["price"] = product["selling_price"]

        row_number = None
        for index, record in enumerate(existing, start=2):
            existing_code = str(record.get("product_code") or record.get("id") or "").strip()
            if existing_code == str(code).strip():
                row_number = index
                break

        row = [product.get(header, "") for header in PRODUCT_HEADERS]
        if row_number:
            sheet.update(f"A{row_number}", [row])
        else:
            sheet.append_row(row)

    return {"ok": True, "products": records_to_list(sheet)}
