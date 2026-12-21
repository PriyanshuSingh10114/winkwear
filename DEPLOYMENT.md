# Wink & Wear — Production Deployment Guide (AWS)

> **Safety Notice:** Do not push changes, modify live AWS resources, or run production database mutations without explicit owner approval. Never commit `.env` files, private keys, or merchant credentials.

---

## 1. Confirmed Infrastructure & Endpoints

| Component | Environment | URL / Identifier |
| :--- | :--- | :--- |
| Frontend (Local Dev) | Development | `http://localhost:5173` |
| Backend (Local Dev) | Development | `http://localhost:5000` |
| Frontend (Production) | S3 + CloudFront | `https://winkandwear.com` (`www.winkandwear.com`) |
| Backend (Production) | EC2 + Docker + Reverse Proxy | `https://api.winkandwear.com` |
| S3 Bucket *(from `FrontEnd/deploy-frontend.sh`)* | Production | `s3://winkandwear-s3-bucket` |
| CloudFront Distribution *(from `FrontEnd/deploy-frontend.sh`)* | Production | `E17LGT9CFW9S88` |

*(Note: `deploy/aws-deploy.ps1` referenced `winkwear-frontend-prod`. Confirm the active live bucket name in AWS Console before syncing.)*

---

## 2. Environment Separation

### FrontEnd (`Vite`)
- **`FrontEnd/.env.development`** — Used automatically by `npm run dev` (`VITE_API_BACKEND_URL=http://localhost:5000`).
- **`FrontEnd/.env.production`** — Used automatically by `npm run build` (`VITE_API_BACKEND_URL=https://api.winkandwear.com`).
- **`FrontEnd/.env.example`** — Non-secret template for contributors.
- Never place private secrets (`MONGODB_URI`, `JWT_SECRET`, `CASHFREE_SECRET_KEY`, `EMAIL_PASS`) in `VITE_*` variables.
- **Important:** Vite loads `.env` in all modes; ensure your local `FrontEnd/.env` does not override `.env.production` values when running `npm run build`! Use `npm run build -- --mode production` (or keep `FrontEnd/.env` free of overrides that conflict with `.env.production`).

### BackEnd (`Node.js / Express`)
- Runtime `.env` lives **only** on EC2 (never copied into Docker images — excluded via `.dockerignore`).
- Startup validation in `BackEnd/src/config/env.js` fails fast in `NODE_ENV=production` when:
  - `MONGODB_URI` is missing.
  - `JWT_SECRET` is missing or shorter than 32 characters.
  - `PORT` is outside `1–65535`.
  - `ONLINE_PAYMENTS_ENABLED=true` without both `CASHFREE_APP_ID` and `CASHFREE_SECRET_KEY`.
- Cashfree & dynamic UPI QR stay safely disabled (**Coming Soon**) when `ONLINE_PAYMENTS_ENABLED=false` or credentials are absent. Cash on Delivery remains fully functional.

---

## 3. Frontend Deployment (Amazon S3 + CloudFront)

```bash
cd FrontEnd
npm ci
npm run lint
npm run build -- --mode production
```

Verify **before uploading**:
- `dist/index.html`, `dist/robots.txt`, `dist/sitemap.xml`, `dist/manifest.json`, `dist/sw.js`, `dist/assets/` exist.
- Production JS bundles point to `https://api.winkandwear.com` and contain **zero** `http://localhost:5000` API references.

Upload with proper cache headers:
```bash
# 1. Immutable hashed assets (1 year)
aws s3 sync FrontEnd/dist/assets/ s3://winkandwear-s3-bucket/assets/ \
  --delete \
  --cache-control "public, max-age=31536000, immutable"

# 2. Other static files (1 day)
aws s3 sync FrontEnd/dist/ s3://winkandwear-s3-bucket/ \
  --exclude "assets/*" --exclude "index.html" --exclude "sw.js" \
  --cache-control "public, max-age=86400"

# 3. HTML & Service Worker (never cached stale)
aws s3 cp FrontEnd/dist/index.html s3://winkandwear-s3-bucket/index.html \
  --cache-control "no-cache, no-store, must-revalidate" \
  --content-type "text/html"
aws s3 cp FrontEnd/dist/sw.js s3://winkandwear-s3-bucket/sw.js \
  --cache-control "no-cache, no-store, must-revalidate" \
  --content-type "application/javascript"

# 4. CloudFront invalidation
aws cloudfront create-invalidation \
  --distribution-id E17LGT9CFW9S88 \
  --paths "/*"
```

**CloudFront SPA routing:** Confirm custom error responses map `403` and `404` → `/index.html` with HTTP `200`.

### Frontend Rollback
Redeploy the previous versioned S3 release (or rebuild from the prior Git commit) and invalidate `/*` on `E17LGT9CFW9S88`.

---

## 4. Backend Deployment (Amazon EC2 + Docker)

```bash
# 1. SSH into EC2 (replace <key.pem> and <ec2-host>)
ssh -i <key.pem> ec2-user@<ec2-host>

# 2. Update repository
cd /path/to/WinkWear
git pull origin main

# 3. Verify runtime .env exists on EC2 (chmod 600 .env) — never commit it
cd BackEnd
ls -l .env

# 4. Rebuild & restart via Docker Compose (binds 127.0.0.1:5000 for reverse proxy)
docker compose build --no-cache
docker compose up -d

# 5. Verify health, readiness & reverse proxy HTTPS
curl -fsS http://127.0.0.1:5000/health
curl -fsS http://127.0.0.1:5000/ready
curl -fsS https://api.winkandwear.com/health
curl -fsS https://api.winkandwear.com/ready
curl -fsS https://api.winkandwear.com/api/payments/config
```

**Reverse Proxy (Nginx / Caddy):** Ensure it forwards `Host`, `X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto` (`https`), preserves `Authorization` and `auth-token` headers, and serves TLS for `api.winkandwear.com`.

### Backend Rollback
```bash
git checkout <previous-stable-commit>
cd BackEnd
docker compose up -d --build
curl -fsS http://127.0.0.1:5000/ready
```

---

## 5. Security & Database Safeguards
- `BackEnd/scripts/seed-products.js` refuses live writes when `NODE_ENV=production` unless `--confirm-production-seed` is passed explicitly.
- Keep separate MongoDB databases for development and production.
- **Action Required:** Rotate the previously committed Gmail app password found in older Git history before enabling outbound production emails.
- Verify no `.env`, `.pem`, or `.key` files are tracked: `git ls-files "*.env*" "*.pem" "*.key"`.
