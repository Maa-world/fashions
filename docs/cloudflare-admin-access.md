# Cloudflare dashboard protection

Protect `https://fashions.maaworld.in/UI/pages/admin.html` with Cloudflare Access. The tracked local `/admin.html` file is a redirect alias, but the current deployed Worker returns an empty 404 for that URL; it is not the protected dashboard destination.

## Required policy

- Application domain: `fashions.maaworld.in`
- Application path: `/UI/pages/admin.html`
- Action: Allow
- Include rule: Emails
- Allowed emails: `myraandaarya@gmail.com`, `maacollections2025@gmail.com`
- Identity provider: Cloudflare (the app accepts all currently available identity providers; Cloudflare is the only one configured)

## Current configuration

- Zero Trust team domain: `maaworld.cloudflareaccess.com`
- Self-hosted Access application: `Maa Fashions Admin`
- Policy: `Maa Fashions Admin Access`
- The application protects only `fashions.maaworld.in/UI/pages/admin.html`; the storefront remains public.
- The live `/admin.html` alias currently returns 404. Do not treat this as an Access bypass; deploy and test the tracked alias separately if that URL is expected to work.
- A clean-browser request redirects to the login page on `maaworld.cloudflareaccess.com`. Its visible header still shows the previous `snowy-bird-9973.cloudflareaccess.com` label, although the header link points to the new hostname.
- Successful sign-in as either allowed email and denial of a non-allowed account still need an owner-run browser test.

## Setup

1. In Cloudflare Zero Trust, open Access → Applications and select `Maa Fashions Admin`.
2. Confirm the destination is `fashions.maaworld.in/UI/pages/admin.html` and the `Maa Fashions Admin Access` policy allows only the two emails above.
3. Keep the Cloudflare identity provider selected unless the organization intentionally adds and reviews another provider.
4. Test in a private browser window. The allowed administrator must complete sign-in and reach the dashboard; a different account must be denied.

## Defense in depth

- The dashboard page contains `noindex,nofollow,noarchive` metadata and no-store response headers; these do not restrict access.
- Cloudflare Access prevents viewing it without the approved account.
- Legacy Apps Script reads and writes, including `saveOrder`, check the email allow-list. It is not a public customer-order endpoint.
- Redeploy the Apps Script after changing its source; existing deployments retain their published version.

## Testing

A clean-browser request to `/UI/pages/admin.html` was verified to redirect to the Cloudflare Access login page on `maaworld.cloudflareaccess.com`, which offers the configured Cloudflare identity provider. The login page's visible team label still shows the previous team name; confirm it refreshes after Cloudflare propagation. The live `/admin.html` request currently returns an empty 404, while the tracked local file redirects to `/UI/pages/admin.html`. Complete sign-in checks for both allowed accounts and a non-allowed account in a private browser window. If the alias is required, deploy the tracked file and verify it redirects into the protected route.
