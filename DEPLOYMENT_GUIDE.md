# Wink & Wear — Deployment & Rollback Guide

> **Safety Notice:** Do **not** deploy, push changes, or modify live AWS infrastructure without explicit owner approval.

---

## 1. Architecture Overview
- **FrontEnd:** Static Vite build deployed to **Amazon S3 + CloudFront** (or containerized via `FrontEnd/Dockerfile` → Nginx).
- **BackEnd:** Express 5 API containerized via `BackEnd/Dockerfile` (Node 20 Alpine, non-root `nodejs` user, port `5000`, healthcheck `/health`).
- **Database:** MongoDB Atlas (no destructive schema migrations introduced; `User.role` defaults safely to `"user"` and `BusinessEnquiry` is a new collection).
- **Admin:** Static Vite build (`Admin/dist/`) configured with `VITE_API_BASE_URL`.

---

## 2. Required Environment Variables

### BackEnd (Runtime)
- `NODE_ENV=production`
- `PORT=5000`
- `TRUST_PROXY=1` (when behind ALB / Nginx / CloudFront / App Runner)
- `MONGODB_URI=<atlas-connection-string>`
- `JWT_SECRET=<strong-random-32+-char-secret>` **(Required in production)**
- `ADMIN_API_KEY=<strong-random-admin-key>` *(Required for Admin API-key access)*
- `VITE_API_FRONTEND_URL=https://winkandwear.com`
- `VITE_API_BACKEND_URL=https://<api-domain>`
- `CLIENT_URL=https://winkandwear.com`
- `ADMIN_URL=https://<admin-domain>` *(optional if Admin hosted separately)*
- `GOOGLE_CLIENT_ID=<oauth-client-id>`
- `GOOGLE_GEMINI_API=<gemini-api-key>`
- `EMAIL_USER=<sender-email>` / `EMAIL_PASS=<new-rotated-app-password>`
- `STRIPE_SECRET_KEY=<live-or-test-key>` / `STRIPE_WEBHOOK_SECRET=<webhook-secret>`

### FrontEnd (Build-Time)
- `VITE_API_BACKEND_URL=https://<api-domain>`
- `VITE_API_FRONTEND_URL=https://winkandwear.com`
- `VITE_SITE_URL=https://winkandwear.com`
- `VITE_GOOGLE_CLIENT_ID=<oauth-client-id>`
- `VITE_USD_TO_INR_RATE=85`

### Admin (Build-Time)
- `VITE_API_BASE_URL=https://<api-domain>`

---

## 3. Pre-Deployment Checklist
1. Rotate the previously exposed Gmail app password.
2. Reconcile S3 bucket naming drift:
   - `FrontEnd/deploy-frontend.sh` uses `s3://winkandwear-s3-bucket` + CloudFront `E17LGT9CFW9S88`.
   - `deploy/aws-deploy.ps1` uses `winkwear-frontend-prod`.
   Confirm the actual live production bucket & distribution ID before running either script.
3. Build and test Docker images on a host with Docker Desktop running:
   ```bash
   docker build -t winkwear-backend:<tag> BackEnd/
   docker build --build-arg VITE_API_BACKEND_URL=https://<api-domain> -t winkwear-frontend:<tag> FrontEnd/
   ```
4. Confirm CI workflow `.github/workflows/ci.yml` passes on the target commit.

---

## 4. Deployment Steps

### BackEnd
1. Build and push container image `winkwear-backend:<tag>` to ECR/host.
2. Deploy with updated runtime environment variables.
3. Verify `GET https://<api-domain>/health` returns HTTP `200`.

### FrontEnd (S3 + CloudFront)
1. Install & build:
   ```bash
   npm ci --prefix FrontEnd
   VITE_SITE_URL=https://winkandwear.com npm run build --prefix FrontEnd
   ```
2. Sync hashed assets (1-year immutable cache):
   `aws s3 sync FrontEnd/dist/assets/ s3://<bucket>/assets/ --cache-control "public, max-age=31536000, immutable"`
3. Sync remaining static files:
   `aws s3 sync FrontEnd/dist/ s3://<bucket>/ --exclude "assets/*" --exclude "index.html" --exclude "sw.js" --cache-control "public, max-age=86400"`
4. Upload `index.html` and `sw.js` with no-cache headers:
   `aws s3 cp FrontEnd/dist/index.html s3://<bucket>/index.html --cache-control "no-cache, no-store, must-revalidate" --content-type "text/html"`
   `aws s3 cp FrontEnd/dist/sw.js s3://<bucket>/sw.js --cache-control "no-cache, no-store, must-revalidate" --content-type "application/javascript"`
5. Ensure CloudFront custom error responses map `403` and `404` → `/index.html` (`200`) for SPA routing.
6. Create CloudFront invalidation for `/*`.

### Post-Deployment Validation
```bash
node deploy/validate-production.js https://<api-domain> https://winkandwear.com
```
Also verify `/robots.txt`, `/sitemap.xml`, `/business-enquiries`, `/about` (3 team cards), and mobile checkout on a real device.

---

## 5. Rollback Procedure
1. **FrontEnd:** Redeploy the previous S3 version/artifact (or rebuild from commit `c33948b`) and invalidate CloudFront `/*`.
2. **BackEnd:** Roll back container image tag to previous release (or revert to `c33948b` and restart). All DB changes are additive and backward-compatible.
3. **Service Worker:** If a client ever caches an undesired fallback, deploy an updated `sw.js` incrementing `CACHE_NAME` or unregistering caches; `no-cache` headers on `sw.js` ensure rapid propagation.
