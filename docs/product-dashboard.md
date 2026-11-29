# Product upload dashboard

The dashboard is available at `/UI/pages/admin.html`; `/admin.html` redirects there.

## Features

- Add and edit products
- Delete products
- Import multiple products with CSV
- Upload product images to Google Drive
- Search and refresh products
- Required fields and availability controls

## Backend setup

The current dashboard uses the FastAPI backend. Follow the setup in `DEPLOYMENT.md`; set `ADMIN_API_KEY` on the server and enter it in the dashboard at runtime. Never put the key in a public JavaScript file.

The legacy `Core/apps-script/Code.gs` is not the dashboard backend. Its source requires the email allow-list for all actions, including `saveOrder`; it is not a public customer-order endpoint. Redeploy it after source changes because existing deployments retain their published version.

## 4. CSV format

Use the column names from `Core/data/products_template.csv`. Required fields:

- id
- product_name
- category
- product_type
- price
- short_description

The dashboard's Product code field is stored as `id`, and its Price field is stored as `price`. Optional fields include subcategory, currency, image URLs, video URLs, availability, featured, WhatsApp message, and sort order.

## 5. Image upload

Add image URLs directly to the product record and use HTTPS links. Keep one consistent product image size.

## Restricted access

The dashboard is protected in two layers:

1. Cloudflare Access must protect `/UI/pages/admin.html`; `noindex` headers are not access control.
2. FastAPI admin endpoints require the server-side `ADMIN_API_KEY`.

### Configure Cloudflare Access

1. Open the Cloudflare Zero Trust dashboard.
2. Create an Access application for `/UI/pages/admin.html` on `fashions.maaworld.in`.
3. Set the policy action to **Allow**.
4. Add an **Emails** include rule for `maacollections2025@gmail.com`.
5. Enable Google or One-time PIN login.
6. Save and test in a private/incognito browser window.

Do not rely only on hiding the dashboard link or JavaScript checks. Cloudflare Access must protect the page before it reaches the browser.

## Security note

Do not publish the dashboard link publicly unless access is restricted. Apps Script authorization is the recommended protection. The dashboard should only be shared with authorized administrators.
