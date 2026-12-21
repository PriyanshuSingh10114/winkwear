# Wink & Wear — Security Audit Report

**Audit Date:** 2026-12-22  
**Scope:** `BackEnd/`, `FrontEnd/`, `Admin/`, Dockerfiles, CI workflows, dependencies.

---

## 1. Dependency Vulnerability Summary (`npm audit --audit-level=low`)

| Package | Initial Vulnerabilities | Current Vulnerabilities | Method |
| :--- | :--- | :--- | :--- |
| `BackEnd` | 18 (4 critical, 12 high, 2 moderate) | **0** | Removed unused LangChain/Razorpay/direct `mongodb`; updated `axios`, `compression`, `mongoose`, `multer`, `nodemailer`; `npm audit fix` (no `--force`) |
| `FrontEnd` | 10 (2 critical, 6 high, 2 moderate) | **0** | Removed unused Stripe/PostCSS/Sharp; updated React, Router, Axios, Vite, Tailwind, ESLint; `npm audit fix` (no `--force`) |
| `Admin` | 7 (2 critical, 3 high, 2 moderate) | **0** | Updated React, Router, Vite, ESLint; `npm audit fix` (no `--force`) |

---

## 2. Controls Implemented & Verified

| Control | Status | Implementation |
| :--- | :--- | :--- |
| Secret Removal | **Resolved** | Removed hardcoded Gmail credentials & `"secret_ecom"` fallback from `BackEnd/src/config/env.js`. Production throws if `JWT_SECRET` missing; dev uses ephemeral CSPRNG secret. |
| JWT Auth & Expiration | **Resolved** | `expiresIn: "7d"`, payload verification (`data?.user?.id`), supports `auth-token` and `Bearer`. |
| Password Hashing | **Verified** | `bcryptjs` (cost 10) with on-the-fly legacy plaintext migration on login. Min length 8 enforced on signup. |
| Admin Route Protection | **Resolved** | `requireAdmin` protects `POST /addproduct`, `POST /removeproduct`, `POST /api/products/upload`, `GET /api/business-enquiries`, `PUT /api/business-enquiries/:id/status`. Supports DB `role: "admin"` or timing-safe `x-admin-api-key`. |
| CORS Allowlist | **Resolved** | Strict `Set` allowlist rejecting unauthorized origins with HTTP `403`. Verified in automated test. |
| HTTP Security Headers | **Resolved** | `helmet` (`crossOriginResourcePolicy: "cross-origin"`), `x-powered-by` disabled, Nginx headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`). |
| API Rate Limiting | **Resolved** | `express-rate-limit` (named export): global 300/15m, auth 20/15m, chatbot 30/15m, newsletter 10/15m, checkout 20/15m, B2B enquiries 10/15m. |
| Upload Security | **Resolved** | MIME allowlist (JPG/PNG/WebP/GIF only, SVG blocked), UUID filenames, 5 MB limit, `files: 1`, `X-Content-Type-Options: nosniff` on `/uploads`. |
| TLS Verification | **Resolved** | Removed `rejectUnauthorized: false` from `pincodeService.js`; added 5 s timeout. |
| Injection & Mass Assignment | **Resolved** | Field allowlists in `signup`, `addProduct`, `updateUserProfile`, `createEnquiry`; primitive coercion in `getAllProducts`; numeric `itemId` check + `markModified("cartData")` in `cartService.js`; `ObjectId.isValid` checks. |
| Order Integrity | **Resolved** | Authoritative server-side DB price lookup + `calculateOrderTotals` for both Stripe and COD orders; 15-second duplicate COD order guard; cancellation limited to `Placed`/`Processing`. |
| Email HTML Escaping | **Resolved** | `BackEnd/src/utils/escapeHtml.js` applied to order, Stripe, and B2B notification emails. |
| Spam Protection (B2B) | **Resolved** | Honeypot `website` field silently drops automated bot submissions + rate limiting. |
| Error Handling | **Resolved** | Redacts internal 500 error messages when `NODE_ENV=production`; clean Multer 400/413 responses and JSON 404 handler. |
| PWA Security | **Resolved** | `public/sw.js` excludes `/api/`, `/uploads/`, `/cart`, `/place-order`, `/payment-success`, `/orders`, `/profile`, `/login` and uses network-first navigation. |
| Stripe Webhook | **Verified** | Mounted with `express.raw({ type: "application/json" })` prior to `express.json()`; duplicate mount removed from `paymentRoutes.js`. |

---

## 3. Open Security Action Items

1. **CRITICAL — Rotate Exposed Gmail App Password:** Previous commits contained a Gmail app password (`ieqoqbymehkiacrf`) in `BackEnd/src/config/env.js`. Revoke it immediately in Google Account Security and consider scrubbing Git history if repository is public.
2. **Admin Auth Architecture:** `Admin` now stores an optional API key in `sessionStorage` rather than `localStorage`. For multi-admin production teams, implement a dedicated Admin login backed by MongoDB `role: "admin"` accounts.
3. **Production Env Verification:** Ensure `NODE_ENV=production`, `JWT_SECRET`, `ADMIN_API_KEY`, `STRIPE_WEBHOOK_SECRET`, and `CLIENT_URL` are populated in the live runtime environment before deploying.
