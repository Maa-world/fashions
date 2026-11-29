# Maa Fashions FastAPI Backend

FastAPI backend for products and orders stored in Google Sheets.

## Required environment

- `SPREADSHEET_ID`
- `PRODUCTS_SHEET`
- `ORDERS_SHEET`
- `ORDERS_SPREADSHEET_ID` (private spreadsheet; orders are rejected if unset)
- `PUBLIC_ORDER_SUBMISSIONS_ENABLED` (defaults to `false`; enable only after rate limiting and bot controls are configured)
- `ADMIN_API_KEY`
- `GOOGLE_APPLICATION_CREDENTIALS`

## Run locally

```powershell
cd C:\Users\Shashank\fashions\Core\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
$env:SPREADSHEET_ID="1t8CTk9tdC0oOmhiBqREZkb-4aUApHhuuj-Z2g8wMaTw"
$env:ADMIN_API_KEY="replace-with-a-long-random-secret"
$env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\service-account.json"
uvicorn app:app --reload --port 8000
```

API documentation: `http://localhost:8000/docs`

## Endpoints

- `GET /api/health`
- `GET /api/products` — public, excludes `cost_price`
- `GET /api/admin/products` — admin, all columns
- `POST /api/products` — admin
- `DELETE /api/products/{product_code}` — admin
- `POST /api/orders` — public
- `PATCH /api/orders/{order_reference}` — admin

Admin endpoints require:

```text
x-admin-key: YOUR_ADMIN_API_KEY
```
