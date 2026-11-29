# Project structure

## UI

- `UI/pages/` — home, catalogue, and admin HTML pages
- `UI/css/` — shared website and dashboard styles
- `UI/js/` — shared components, cart, and browser scripts
- `UI/pages/cart.html` — cart and WhatsApp checkout page
- `UI/assets/payment-qr.svg` — placeholder UPI payment QR

## Core

- `Core/apps-script/` — Google Sheets and Google Drive backend
- `Core/data/` — CSV templates and catalogue data examples

## Documentation

- `docs/` — setup guides and workflows
- `DEPLOYMENT.md` — deployment guide
- `PROJECT_STRUCTURE.md` — repository structure

## Deployment

- `Dockerfile` — local static website container
- `docker-compose.yml` — local Docker service
- `wrangler.jsonc` — Cloudflare deployment configuration
- `_headers` — static security headers
- `robots.txt` — crawler exclusions
- `NGINX-admin.conf` — optional Nginx dashboard restriction reference

## Recommended conventions

- Keep each HTML page in the repository root while the site remains static.
- Keep shared scripts and styles separate from page-specific HTML.
- Keep secrets and Apps Script Web App URLs out of Git where possible.
- Place operational guides in `docs/`.
- Add new product data files under `data/`.
