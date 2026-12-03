# ITSSPOTLIGHT — Outdoor Media & DOOH Advertising Marketplace

Official Website: https://itsspotlight.com/
Primary CMS/ERP integration: https://spotx.in/ (adapter architecture)
Brand Palette (Locked from Logo): `#0b0b0b` (Black) · `#ea4d24` (Spotlight Orange-Red) · `#f7f7f8` (Light Surface) · `#ffffff` (White)

## Repository Structure
- `docs/PRODUCT_TECHNICAL_SPEC.md` — Product, UX, and technical specification (v2.0).
- `index.html`, `css/styles.css`, `js/app.js`, `data/inventory.json`, `assets/logo-itsspotlight.svg` — Production-ready static frontend at repo root (deploys instantly on GitHub Pages, Netlify, or Vercel).
- `robots.txt` & `sitemap.xml` — SEO crawler and indexing configuration.
- `backend/` — Node.js + Express + TypeScript API, PostgreSQL schema, JWT/MFA/RBAC middleware, Razorpay webhook handling, notifications, SSE, a CMS/ERP adapter interface, and Vitest security tests.
- `backend/src/services/cmsAdapter.service.ts` — SpotX-backed CMS/ERP adapter implementation.
- `docker-compose.yml` — One-command PostgreSQL + Backend deployment.
- `.github/workflows/deploy-pages.yml` — Automatic GitHub Pages deployment on push to `main`.

## Locked 5-Panel Architecture
1. **Public Website** — Select Media > Select Frame (8 options BEFORE upload) > Upload > Live Preview > Admin Approval > Checkout > Payment > Email + WhatsApp Confirmation; plus Blog, News/Updates, and official social links (Meta, Snapchat, Google, X, LinkedIn).
2. **Super Admin** — Admin approval requires the authenticated backend, which uses Argon2id + TOTP MFA. The static preview does not grant admin access. Full control to inspect, edit/annotate, approve, or disapprove creatives (no vulgar content), plus Super Admin vs Media Vendor permissions matrix.
3. **Media Vendor** — Strict vendor isolation. Manage own screens and view Admin-approved creatives only.
4. **Inventory Engine** — Auto-synced stock matrix (Total, Available, Reserved, Booked). Updates automatically after verified payment.
5. **AI Agent** — Low-stock & discrepancy monitoring plus advisory content flags; strictly blocked from approving creatives.

## Upload to GitHub & Go Live

The GitHub Actions workflow deploys the static frontend when changes are pushed to `main`. Enable **Settings → Pages → Build and deployment → GitHub Actions** in the repository.

## Running the Full-Stack Backend Locally

Copy the environment templates and fill in private values before starting Docker Compose. Use the same PostgreSQL password in `.env` and in `backend/.env`'s `DATABASE_URL`. Set the CMS adapter credentials only if you intend to connect to SpotX.

```bash
cp .env.example .env
cp backend/.env.example backend/.env
docker compose up -d --build
```

## Static Admin Preview

The static website does not grant admin access. Creative approval requires the authenticated backend; do not put credentials in the frontend.
