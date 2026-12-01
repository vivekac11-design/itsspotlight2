# ITSSPOTLIGHT — Outdoor Media & DOOH Advertising Marketplace

Official Website: https://itsspotlight.com/
Brand Palette (Locked from Logo): `#0b0b0b` (Black) · `#ea4d24` (Spotlight Orange-Red) · `#f7f7f8` (Light Surface) · `#ffffff` (White)

## Repository Structure
- `index.html`, `css/styles.css`, `js/app.js`, `data/inventory.json`, `assets/logo-itsspotlight.svg` — Production-ready static frontend at repo root (deploys instantly on GitHub Pages, Netlify, or Vercel).
- `robots.txt` & `sitemap.xml` — SEO crawler and indexing configuration.
- `backend/` — Complete Node.js + Express + TypeScript backend API with 21-table PostgreSQL schema (`migrations/002_marketplace_schema.sql`), JWT + MFA + RBAC, 8-frame Creative Engine, Strict Admin Approval, Razorpay HMAC Webhook Verification, Idempotent Email/WhatsApp Notifications, SSE sync, AI Assistant, and Vitest security tests.
- `docker-compose.yml` — One-command PostgreSQL + Backend deployment.
- `.github/workflows/deploy-pages.yml` — Automatic GitHub Pages deployment on push to `main`.

## Locked 5-Panel Architecture
1. **Public Website** — Select Media > Select Frame (8 options BEFORE upload) > Upload > Live Preview > Admin Approval > Checkout > Payment > Email + WhatsApp Confirmation; plus Blog, News/Updates, and official social links (Meta, Snapchat, Google, X, LinkedIn).
2. **Super Admin** — Admin approval requires the authenticated backend, which uses Argon2id + TOTP MFA. The static preview does not grant admin access. Full control to inspect, edit/annotate, approve, or disapprove creatives (no vulgar content), plus Super Admin vs Media Vendor permissions matrix.
3. **Media Vendor** — Strict vendor isolation. Manage own screens and view Admin-approved creatives only.
4. **Inventory Engine** — Auto-synced stock matrix (Total, Available, Reserved, Booked). Updates automatically after verified payment.
5. **AI Agent** — Low-stock & discrepancy monitoring plus advisory content flags; strictly blocked from approving creatives.

## How to Upload to GitHub & Go Live
```bash
# 1. Unzip this folder and enter it
cd itsspotlight-github-repo

# 2. Initialize Git and commit
git init
git add .
git commit -m "Initial commit: ITSSPOTLIGHT 5-panel DOOH marketplace"

# 3. Link your GitHub repository and push
git branch -M main
git remote add origin https://github.com/<YOUR-USERNAME>/<YOUR-REPO>.git
git push -u origin main
```
Then open **GitHub Repo → Settings → Pages → Source: GitHub Actions** (or `Deploy from a branch` → `main` / `/(root)`). Your site will be live in ~1 minute.

## Running the Full-Stack Backend Locally

```bash
# Copy these templates, then fill in private values. Use the same database
# password in .env and in backend/.env's DATABASE_URL.
cp .env.example .env
cp backend/.env.example backend/.env
docker compose up -d --build
```
