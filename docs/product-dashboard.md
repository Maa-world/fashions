# Product upload dashboard

The dashboard is available at `/admin.html`.

## Features

- Add and edit products
- Delete products
- Import multiple products with CSV
- Upload product images to Google Drive
- Search and refresh products
- Required fields and availability controls

## 1. Configure Apps Script

1. Open Google Apps Script: https://script.google.com/
2. Create a new project.
3. Copy `apps-script/Code.gs` into `Code.gs`.
4. Add `apps-script/appsscript.json` in project settings as the manifest.
5. Update `SHEET_ID` if it differs from the live catalogue sheet.
6. Update `ALLOWED_EMAILS` with your Google account email.
7. Update `DRIVE_FOLDER_ID` with the Google Drive folder ID, or leave it blank to use Drive root.

## 2. Deploy Apps Script

1. Select **Deploy** → **New deployment**.
2. Choose **Web app**.
3. Execute as: **Me**.
4. Who has access: **Anyone**.
5. Deploy and copy the generated Web App URL.

The email allow-list still restricts write and read operations. Google Apps Script may require authorization for Sheets and Drive.

## 3. Connect the dashboard

Update `DASHBOARD_CONFIG.appsScriptUrl` in `admin.js`:

```js
appsScriptUrl: 'YOUR_APPS_SCRIPT_WEB_APP_URL'
```

## 4. CSV format

Use the column names from `data/products_template.csv`. Required fields:

- id
- product_name
- category
- product_type
- price
- short_description

Optional fields include subcategory, currency, image URLs, video URLs, availability, featured, WhatsApp message, and sort order.

## 5. Image upload

For the most reliable setup:

- Upload each product image through the dashboard form.
- Or place images in a public Google Drive folder and paste direct image URLs.
- Keep one consistent product image size.

Uploaded files are stored in the configured Drive folder and made viewable through their public links.

## Restricted access

The dashboard is protected in two layers:

1. Cloudflare Access blocks unauthenticated visitors from `/admin.html`.
2. Apps Script allows only `maacollections2025@gmail.com` to read or change products.

### Configure Cloudflare Access

1. Open the Cloudflare Zero Trust dashboard.
2. Create an Access application for `/admin.html` on `fashions.maaworld.in`.
3. Set the policy action to **Allow**.
4. Add an **Emails** include rule for `maacollections2025@gmail.com`.
5. Enable Google or One-time PIN login.
6. Save and test in a private/incognito browser window.

Do not rely only on hiding the dashboard link or JavaScript checks. Cloudflare Access must protect the page before it reaches the browser.

## Security note

Do not publish the dashboard link publicly unless access is restricted. Apps Script authorization is the recommended protection. The dashboard should only be shared with authorized administrators.
