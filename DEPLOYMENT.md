# Deployment Instructions

This guide explains how to deploy the Maa Fashions website, catalogue dashboard, Google Sheets integration, and Cloudflare Access protection.

## 1. Prerequisites

- A Cloudflare account with access to the `fashions.maaworld.in` zone
- A Google account that owns or can edit the product spreadsheet
- Docker Desktop for local testing
- Optional: Cloudflare Workers/Wrangler for static deployment

## 2. Local setup

From the project directory:

```powershell
cd C:\Users\Shashank\fashions
docker compose up --build -d
```

Open:

- Home page: `http://localhost:8080/index.html`
- Catalogue: `http://localhost:8080/catalogue.html`
- Dashboard: `http://localhost:8080/admin.html`

Stop the local site:

```powershell
docker compose down
```

## 3. Google Sheets setup

Open the live sheet:

`fashions-products-live`

The sheet must contain a tab named `Products` with these headers:

- `id`
- `category`
- `subcategory`
- `product_type`
- `product_name`
- `price`
- `currency`
- `short_description`
- `image_url_1`
- `image_url_2`
- `image_url_3`
- `image_url_4`
- `video_url_1`
- `video_url_2`
- `availability`
- `featured`
- `whatsapp_message`
- `sort_order`

For public catalogue reads, share the sheet as:

- General access: `Anyone with the link`
- Role: `Viewer`

The public catalogue reads the configured sheet ID and tab GID in `script.js`:

- Spreadsheet ID: `1t8CTk9tdC0oOmhiBqREZkb-4aUApHhuuj-Z2g8wMaTw`
- Tab GID: `234732728`

## 4. Configure the FastAPI backend

The backend source is in `Core/backend` and uses a Google service account for Sheets access.

1. Create a Google Cloud service account.
2. Download its JSON key.
3. Save it as `Core/backend/google-service-account.json`.
4. Share the spreadsheet with the service-account email as an Editor.
5. Set a strong admin key:

```powershell
$env:ADMIN_API_KEY="replace-with-a-long-random-secret"
```

The API runs on port `8000` through Docker Compose.

## 5. Connect the dashboard and cart

Set the FastAPI URL in `UI/js/admin.js`. The admin key is never stored in code; enter it in the **Admin key** field on the dashboard:

```javascript
const DASHBOARD_CONFIG = {
  apiBaseUrl: 'http://localhost:8000',
};
```

Set the public API URL in `UI/pages/cart.html`:

```javascript
window.MAA_ORDER_CONFIG = {
  apiBaseUrl: 'http://localhost:8000',
};
```

Use the public HTTPS API URL in production.

## 6. Deploy the static website

### Cloudflare Pages or Workers

The project includes `wrangler.jsonc` and can be deployed as static assets.

If Wrangler is not installed:

```powershell
npm install --global wrangler
wrangler login
```

Preview locally:

```powershell
wrangler dev
```

Deploy:

```powershell
wrangler deploy
```

Configure the Cloudflare Worker/Pages project to publish the repository root. The assets directory must be `.` as configured in `wrangler.jsonc`.

### Docker deployment

Build and run:

```powershell
docker compose up --build -d
```

The container publishes the static site on port `8080`.

For a public server, configure HTTPS and reverse-proxy port `8080`, or publish the Docker container through your hosting platform.

## 7. Protect the dashboard with Cloudflare Access

This step is required before exposing `/UI/pages/admin.html` publicly. `/admin.html` is only a redirect alias.

1. Open Cloudflare Zero Trust.
2. Open **Access** → **Applications**.
3. Create a **Self-hosted** application.
4. Set the application domain to `fashions.maaworld.in`.
5. Set the application path to `/UI/pages/admin.html`.
6. Add a login provider such as Google or One-time PIN.
7. Add an **Include** rule:

```text
Emails: maacollections2025@gmail.com
```

8. Set the policy action to **Allow**.
9. Save and test in a private browser window.

A dashboard link must not be shared until Cloudflare Access is active.

## 8. Deploy security headers

Cloudflare Pages/Workers should retain:

- `X-Robots-Tag: noindex, nofollow, noarchive` for `/admin.html` and `/UI/pages/admin.html`
- `Cache-Control: no-store, private` for `/admin.html` and `/UI/pages/admin.html`

The repository includes:

- `robots.txt`
- `_headers`
- `docs/cloudflare-admin-access.md`

If Cloudflare Workers does not process `_headers`, add the headers through the Cloudflare dashboard or Worker response logic.

## 9. Deployment checklist

- Google Sheet contains the latest products.
- Sheet sharing is **Anyone with the link → Viewer**.
- `ORDERS_SPREADSHEET_ID` points to a separate private spreadsheet.
- `ADMIN_API_KEY` is set on the backend and is not stored in public JavaScript.
- The dashboard/API URL is configured for the production HTTPS backend.
- Cloudflare Access protects `/UI/pages/admin.html`.
- Cloudflare Access allows only `maacollections2025@gmail.com`.
- Google product images use direct public URLs.
- The catalogue loads at `/catalogue.html`.
- The dashboard loads only after administrator login.
- Unauthorized browser sessions cannot access `/UI/pages/admin.html`.
- Quick view, search, filters, and WhatsApp links are tested.

## 10. Update and redeploy

After code changes:

```powershell
docker compose up --build -d
```

For Cloudflare:

```powershell
wrangler deploy
```

After only adding or editing sheet records, no redeployment is required. Refresh the website to load the latest sheet data.

## 11. Rollback

If a deployment is faulty:

1. Redeploy the previous Git commit or Docker image.
2. Restore the Google Sheet from a prior version through File → Version history.
3. Recheck Cloudflare Access policy and Apps Script deployment permissions.
4. Test `/catalogue.html` and `/admin.html` in separate browser sessions.

## Google service-account setup

The FastAPI backend needs a Google service-account JSON credential file to read and update Google Sheets.

### 1. Create the service account

1. Open Google Cloud Console.
2. Create or select a project.
3. Open **IAM & Admin** → **Service Accounts**.
4. Create a service account.
5. Open the service account → **Keys**.
6. Select **Add key** → **Create new key** → **JSON**.
7. Download the JSON key file.

### 2. Share the spreadsheet

Share the `fashions-products-live` spreadsheet with the service-account email.

Use the email in the downloaded JSON file:

```text
client_email
```

Give the service account **Editor** access.

### 3. Install the credential locally

Save the downloaded JSON file exactly here:

```text
Core/backend/google-service-account.json
```

Do not rename the credentials field or expose the JSON file publicly. Add this file to `.gitignore`.

### 4. Set the admin key

Create a strong admin key and set it before starting Docker:

```powershell
$env:ADMIN_API_KEY="replace-with-a-long-random-secret"
$env:ORDERS_SPREADSHEET_ID="id-of-the-private-orders-spreadsheet"
```

Enter the same admin key in the **Admin key** field on the dashboard. Never put it in `UI/js/admin.js` or any file that is served publicly.

`ORDERS_SPREADSHEET_ID` must be a separate, private spreadsheet shared only with the service account and the admin. Orders are rejected until it is set.

Keep public order recording disabled until the API is behind rate limiting and bot verification. After those controls are configured, enable it explicitly:

```powershell
$env:PUBLIC_ORDER_SUBMISSIONS_ENABLED="true"
```

### 5. Restart the backend

```powershell
docker compose up --build -d
docker compose logs api --tail 80
```

Verify the products endpoint:

```powershell
curl.exe http://localhost:8000/api/products
```

A valid response should contain:

```json
{"ok":true,"products":[]}
```

or a list of product records.

### 6. Troubleshooting HTTP 500

If `/api/products` returns `500`:

- Confirm `Core/backend/google-service-account.json` is a file, not a directory.
- Confirm the JSON file begins with `{` and contains `private_key` and `client_email`.
- Share the spreadsheet with `client_email` as **Editor**.
- Confirm `SPREADSHEET_ID` matches the live spreadsheet ID.
- Confirm `Products` and `Orders` sheet names are correct.
- Rebuild the API container after changing credential files.
- Check logs with `docker compose logs api --tail 80`.
