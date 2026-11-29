# Maa Fashions

Static jewellery catalogue for `fashions.maaworld.in`, with Google Sheets product management and an administrator dashboard.

## Pages

- `index.html` — home page
- `catalogue.html` — public jewellery catalogue
- `admin.html` — restricted product management dashboard

## Run locally

```powershell
docker compose up --build -d
```

Open:

- `http://localhost:8080/index.html`
- `http://localhost:8080/catalogue.html`
- `http://localhost:8080/admin.html`

Stop the site:

```powershell
docker compose down
```

## Catalogue data

Product details are stored in Google Sheets. The public catalogue reads the configured sheet with the Google Visualization API.

The dashboard reads and writes products through a separately deployed Google Apps Script web app.

## Documentation

- `DEPLOYMENT.md` — website, Apps Script, Docker, and Cloudflare deployment
- `PROJECT_STRUCTURE.md` — repository organization
- `docs/google-sheets-catalogue.md` — sheet structure and update workflow
- `docs/product-dashboard.md` — dashboard setup
- `docs/cloudflare-admin-access.md` — administrator access configuration

## Development

Use feature branches and pull requests. Do not push directly to `main`.

To configure the local Git hook:

```powershell
git config core.hooksPath .githooks
```
