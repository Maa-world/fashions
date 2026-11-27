# Cloudflare dashboard protection

Protect `https://fashions.maaworld.in/admin.html` with Cloudflare Access.

## Required policy

- Application domain: `fashions.maaworld.in`
- Application path: `/admin.html`
- Action: Allow
- Include rule: Emails
- Allowed email: `maacollections2025@gmail.com`

## Setup

1. Open Cloudflare Zero Trust.
2. Open Access → Applications.
3. Create a self-hosted application.
4. Use `fashions.maaworld.in` as the application domain.
5. Set the path to `/admin.html`.
6. Add the email policy above.
7. Choose Google or One-time PIN as the login provider.
8. Save and test in a private browser window.

## Defense in depth

- The dashboard page contains `noindex,nofollow,noarchive` metadata.
- Cloudflare Access prevents viewing it without the approved account.
- Apps Script rejects any write or read request not from `maacollections2025@gmail.com`.
- Do not publish the Apps Script Web App URL publicly outside the dashboard.

## Testing

Use a second browser or private window. Opening `/admin.html` must redirect to login and must not display dashboard content until the allowed account completes authentication.
