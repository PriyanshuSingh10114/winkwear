# Wink & Wear — Production Upgrade & Maintenance Report

**Date:** 2026-12-21  
**Repository:** `e:\React Projects\WinkWear` (`main` branch, base commit `c33948b`)  
**Runtime:** Node.js `v22.13.1`, npm `11.13.0` (engines set to `>=20.0.0`)

---

## 1. Executive Summary

This upgrade audited, hardened, modernized, and validated the existing **Wink & Wear** MERN monorepo (`FrontEnd/`, `BackEnd/`, `Admin/`) without rebuilding from scratch, breaking indexed URLs, modifying production data, or deploying to live infrastructure.

Key outcomes:
- **Vulnerabilities:** Reduced from **35 reported vulnerabilities** (8 critical, 21 high, 6 moderate) across `BackEnd`, `FrontEnd`, and `Admin` to **0 vulnerabilities** without using `npm audit fix --force`.
- **Security Hardening:** Removed hardcoded Gmail credentials and weak fallback `JWT_SECRET`, protected admin product routes with `requireAdmin`, fixed permissive CORS, added Helmet + `express-rate-limit`, secured Multer uploads, fixed TLS verification bypass (`rejectUnauthorized: false`), added server-side pricing for COD orders, mitigated prototype pollution/NoSQL operator injection/mass assignment, and HTML-escaped outbound emails.
- **About Us:** Replaced with a reusable `TEAM_MEMBERS` data module rendering **exactly three** responsive, accessible profile cards: **Priyanshu Singh**, **Priyanshu Singh** (distinct individual), and **Rajat Ranjan Mishra** (neutral placeholder, no fabricated claims). Removed the previously listed extra team profile.
- **SEO Preservation:** Preserved all existing routes, product slugs, `robots.txt`, and `sitemap.xml` (100 URLs). Fixed Product JSON-LD price currency mismatch (USD raw number was emitted as `INR`), locked canonical `SITE_URL` to `https://winkandwear.com`, and added default canonical/OG tags to `index.html`.
- **Builds & Lint:** Fixed all ESLint errors (`FrontEnd`: 5 → 0 errors; `Admin`: 3 → 0 errors). Split `FrontEnd` vendor chunks, clearing Vite's >500 kB warning. All 21 automated backend, security, and SEO checks passed.
- **CI/CD & Dependabot:** Added `.github/dependabot.yml` (npm, Docker, GitHub Actions, weekly grouped updates), `.github/workflows/ci.yml` (read-only validation), and converted `FrontEnd/Dockerfile` to a multi-stage production Nginx image.

> **Immediate Action Required by Owner:** A real Gmail app password (`ieqoqbymehkiacrf`) and email (`artisinghstp5313@gmail.com`) were previously hardcoded in `BackEnd/src/config/env.js` and committed in Git history. **Revoke and rotate that app password immediately** in Google Account Security, then supply new values via runtime environment variables.

---

## 2. Initial Repository Findings

- **Architecture:** Monorepo containing `FrontEnd/` (React 19 + Vite 6 + Tailwind v4), `BackEnd/` (Express 5 + Mongoose 9 + Stripe + Gemini), `Admin/` (React 19 + Vite 6), plus `deploy/` and `docs/`.
- **Git Status:** Clean working tree on `main` (`c33948b`). No `.env`, `.pem`, or secret files tracked in Git (`Admin/.env.example`, `BackEnd/.env.example`, `FrontEnd/.env.example` only).
- **Critical Pre-Existing Defects Found:**
  1. Hardcoded Gmail credentials in `BackEnd/src/config/env.js` and `from` addresses in `orderService.js`, `stripeService.js`, and `newsletterService.js`.
  2. Weak fallback JWT secret `"secret_ecom"` and tokens issued without `expiresIn`.
  3. `/addproduct` and `/removeproduct` completely unauthenticated.
  4. CORS callback returned `callback(null, true)` for disallowed origins with `credentials: true`.
  5. No `helmet` or `express-rate-limit` middleware.
  6. `uploadMiddleware.js` accepted any file type (including `.svg` XSS) with no size limit and used raw file extensions.
  7. `pincodeService.js` disabled TLS verification (`rejectUnauthorized: false`).
  8. `orderService.js` trusted client-supplied prices/totals for COD orders and interpolated raw user strings into HTML emails.
  9. `cartService.js` mutated `user.cartData[itemId]` without validating `itemId` or calling `markModified("cartData")`.
  10. `chatbotService.js` imported `@google/generative-ai` which was **missing from `BackEnd/package.json`** (working only via transitive dependency), referenced a stale **30-day** return policy and `support@winkwear.com` instead of the site's actual **7-day** policy and `support@winkandwear.com`.
  11. `FrontEnd/Dockerfile` ran `npm run dev -- --host` instead of serving built static files.
  12. `Product.jsx` JSON-LD emitted raw USD prices with `"priceCurrency": "INR"`.
  13. `About.jsx` had invalid nested HTML (`<h3>` inside `<p>`) and an extra team profile outside the three requested profiles.
  14. `Admin` components hardcoded `http://localhost:4000` and posted to a non-existent `/uploads` route without auth headers.
  15. No `.github/dependabot.yml` or GitHub Actions CI workflows existed.
  16. S3 bucket mismatch between `FrontEnd/deploy-frontend.sh` (`winkandwear-s3-bucket`, CloudFront `E17LGT9CFW9S88`) and `deploy/aws-deploy.ps1` (`winkwear-frontend-prod`).

---

## 3. Dependency Updates & Dependabot

### Before / After Audit Summary

| Package | Initial Vulnerabilities | Final Vulnerabilities | Net Change |
| :--- | :--- | :--- | :--- |
| `BackEnd` | 18 (4 critical, 12 high, 2 moderate) | **0** | −18 vulnerabilities; 114 unused packages removed |
| `FrontEnd` | 10 (2 critical, 6 high, 2 moderate) | **0** | −10 vulnerabilities; unused Stripe/PostCSS/Sharp deps removed |
| `Admin` | 7 (2 critical, 3 high, 2 moderate) | **0** | −7 vulnerabilities |

### BackEnd Dependency Changes (`BackEnd/package.json`)
- **Removed (0 code usages):** `@langchain/community`, `@langchain/core`, `@langchain/google-genai`, `langchain`, `razorpay`, direct `mongodb` (provided via `mongoose`).
- **Added:** `@google/generative-ai@^0.24.1` (previously missing direct dependency), `helmet@^9.0.0`, `express-rate-limit@^8.7.6`.
- **Updated:**
  - `axios`: `1.18.0` → `^1.22.0`
  - `compression`: `1.8.1` → `^1.8.2`
  - `mongoose`: `9.9.5` → `^9.13.6` (pulls patched `mongodb` driver)
  - `multer`: `2.3.0` → `^2.5.0`
  - `nodemailer`: `10.0.0` → `^10.6.10`
- **Intentionally Deferred Major Upgrades** (breaking-change evaluation recommended before upgrading): `stripe` (`22.2.0` → `23.x`), `dotenv` (`16.6.1` → `18.x`), `google-auth-library` (`10.6.2` → `11.x`).

### FrontEnd Dependency Changes (`FrontEnd/package.json`)
- **Removed (0 code usages):** `@stripe/react-stripe-js`, `@stripe/stripe-js`, `@tailwindcss/postcss`, `autoprefixer`, `postcss`, `sharp`.
- **Updated:**
  - `react` / `react-dom`: `19.1.0` → `^19.3.1`
  - `react-router-dom`: `7.18.3` → `^7.18.8`
  - `axios`: `1.20.0` → `^1.22.0`
  - `react-helmet-async`: `3.0.0` → `^3.2.0`
  - `react-icons`: `5.5.0` → `^5.7.0`
  - `react-toastify`: `11.0.5` → `^11.2.0`
  - `@tailwindcss/vite` / `tailwindcss`: `4.1.11` → `^4.3.5`
  - `vite`: `6.4.3` → `^6.4.6`
  - `@vitejs/plugin-react`: `4.4.1` → `^4.7.0`
  - `@eslint/js` / `eslint`: `9.39.1` → `^9.39.5`
  - `eslint-plugin-react-refresh`: `0.4.20` → `^0.4.26`
  - `globals`: `16.1.0` → `^16.5.0`
  - `@types/react`: `19.1.3` → `^19.3.4`
  - `@types/react-dom`: `19.1.3` → `^19.3.0`

### Admin Dependency Changes (`Admin/package.json`)
- **Updated:** `react` / `react-dom` (`19.1.0` → `^19.3.1`), `react-router-dom` (`7.18.3` → `^7.18.8`), `vite` (`6.4.3` → `^6.4.6`), `@vitejs/plugin-react` (`4.5.0` → `^4.7.0`), `@eslint/js` / `eslint` (`9.27.0` → `^9.39.5`), `eslint-plugin-react-refresh` (`0.4.20` → `^0.4.26`), `globals` (`16.2.0` → `^16.5.0`), `@types/react` (`19.1.6` → `^19.3.4`), `@types/react-dom` (`19.1.5` → `^19.3.0`).

### Note on ESLint Deprecation Warning
- `npm` flagged `eslint@9.39.5` as no longer supported upstream. Upgrading to ESLint 10 and `eslint-plugin-react-hooks` 7 is a major upgrade and was deferred to avoid breaking flat-config compatibility without dedicated migration testing.

### Dependabot Configuration
Created `.github/dependabot.yml` with weekly Monday (`06:00 Asia/Kolkata`) checks and sensible grouping for:
- `npm`: `/BackEnd`, `/FrontEnd`, `/Admin`
- `docker`: `/BackEnd`, `/FrontEnd`
- `github-actions`: `/`

*(Live GitHub Dependabot alert API was not accessible from this local workspace.)*

---

## 4. Security Vulnerabilities Identified & Resolved

| Area | Issue | Resolution |
| :--- | :--- | :--- |
| Secrets | Hardcoded Gmail password & weak `"secret_ecom"` fallback | Removed; `JWT_SECRET` required in production, CSPRNG ephemeral fallback only in dev |
| Admin Auth | `/addproduct`, `/removeproduct` unprotected | Added `requireAdmin` middleware (DB `role === "admin"` or timing-safe `x-admin-api-key`) and `User.role` schema field |
| JWT | Tokens never expired; missing payload checks | Added `expiresIn: "7d"`, `Bearer` + `auth-token` support, payload validation |
| CORS | Allowed all origins with `credentials: true` | Strict `Set` allowlist rejecting unauthorized origins with HTTP `403` |
| HTTP Headers | No security headers; `X-Powered-By` exposed | Disabled `x-powered-by`; added `helmet` with `crossOriginResourcePolicy: "cross-origin"` |
| Rate Limiting | No abuse protection | Added `express-rate-limit` (global 300/15m, auth 20/15m, chatbot 30/15m, newsletter 10/15m, checkout 20/15m) |
| Uploads | Arbitrary file types & unlimited size | Strict MIME allowlist (JPG/PNG/WebP/GIF only, no SVG), UUID filenames, 5 MB limit, `nosniff` on `/uploads` |
| Injection / Mass Assignment | Spread `req.body` into Mongoose models; raw query filters; unchecked `itemId` | Field allowlists in `signup`, `addProduct`, `updateUserProfile`; primitive query coercion; numeric `itemId` validation + `markModified("cartData")` |
| Pricing Integrity | COD orders trusted client-submitted totals | Authoritative server-side DB price lookup & `calculateOrderTotals` in `orderService.js` |
| TLS | `rejectUnauthorized: false` in `pincodeService.js` | Removed bypass and added 5 s timeout |
| Email Security | Raw HTML interpolation in order emails | Added `BackEnd/src/utils/escapeHtml.js` and applied across order & Stripe emails |
| Error Handling | Raw 500 error messages exposed | Redacts 500 messages in production; clean Multer 400/413 responses and JSON 404 handler |
| Order Lifecycle | Orders cancellable even when Shipped | Restricted cancellation to `Placed` and `Processing` statuses; validated `ObjectId` |

---

## 5. UI/UX Improvements

- **About Us:** Modern semantic `<main>` / `<section>` / `<article>` structure, consistent 4:3 media frame, gold accent borders, hover & keyboard `:focus-visible` states, light & dark theme support, 3/2/1 responsive grid.
- **Contact Page (`Contact.jsx`):** Replaced non-functional form with controlled inputs, validation, `mailto:` dispatch to `support@winkandwear.com`, business/partnership enquiry link, and accessible status feedback; removed placeholder phone `+91 9XXXXXXXXX`.
- **Orders & Profile:** Added error/unauthenticated states with login links, restricted avatar file picker to image MIME types, replaced empty `alt=""` with descriptive alt text.
- **Checkout (`PlaceOrder.jsx`):** Added missing `name="zipCode"` attribute on pincode input and forwarded `couponCode` for authoritative COD promo calculation.
- **Navigation & Footer:** Added `aria-label="Wink & Wear"` and `aria-hidden` around stylized Unicode wordmark so screen readers announce the brand name cleanly.
- **Newsletter:** Converted wrapper `<div>` to semantic `<form onSubmit>` for keyboard submission and added accessible input label.
- **Category Hero:** Surfaces live filtered style count (`• N STYLES`).
- **Admin:** Replaced hardcoded `http://localhost:4000` with `VITE_API_BASE_URL` and attached optional admin auth headers.
- **Lint Cleanup:** Resolved all 5 FrontEnd and 3 Admin ESLint errors.

---

## 6. About Us Section Modifications

- Created reusable data module: `FrontEnd/src/data/teamMembers.js` (`TEAM_MEMBERS`).
- **Exact three profiles rendered:**
  1. **Priyanshu Singh** — Lead Developer / Visionary (`https://github.com/PriyanshuSingh10114`)
  2. **Priyanshu Singh** — Frontend Developer / Logic Analyzer (`https://github.com/priyanshsingh11`) — *preserved as a distinct individual; note that earlier README/About.jsx spelled this name as "Priyansh Singh". Please confirm preferred public spelling.*
  3. **Rajat Ranjan Mishra** — Neutral avatar placeholder, configurable `role`, `bio`, `photo`, `github`, and `linkedin` fields left empty (`isConfirmed: false`) so no achievements, titles, or links are fabricated.
- Removed the previously listed extra team profile completely.
- Grid layout: 3 columns on desktop (`>992px`), 2 columns on tablet (`<=992px`), 1 column on mobile (`<=640px`).

---

## 7. SEO Improvements & Preservation Checks

- **Preserved:** All indexed routes (`/`, `/mens`, `/womens`, `/kids`, `/products`, subcategory routes, `/product/:slug`, `/about`, `/contact`, `/privacy-policy`, `/return-exchange`), legacy redirect `/kidss -> /kids`, `FrontEnd/public/robots.txt`, and `FrontEnd/public/sitemap.xml` (verified 100 valid `https://winkandwear.com` URLs).
- **Fixed:**
  - Locked `SITE_URL` in `seoConfig.js` to `import.meta.env.VITE_SITE_URL || "https://winkandwear.com"` so staging/local `VITE_API_FRONTEND_URL` cannot corrupt canonical URLs.
  - Added default `<link rel="canonical" href="https://winkandwear.com/" />` and aligned Open Graph/Twitter descriptions in `FrontEnd/index.html`.
  - Fixed `Product.jsx` JSON-LD `offers.price` to emit INR-converted value matching displayed `formatPrice()` (`priceCurrency: "INR"`).
  - Added `/products` to `FrontEnd/public/llms.txt`.
  - Verified `noindex, nofollow` remains only on private/transactional/404 pages (`cart`, `wishlist`, `login`, `place-order`, `payment-success`, `orders`, `profile`, `404`).
- **Not Fabricated:** No reviews, ratings, traffic figures, or conversion metrics were invented.

---

## 8. Performance Measurements

### Measured FrontEnd Bundle Comparison (`vite build`)
| Metric | Before `manualChunks` | After `manualChunks` |
| :--- | :--- | :--- |
| Main JS chunk | `506.15 kB` (gzip `164.02 kB`) — *Vite warning* | `336.80 kB` (gzip `105.08 kB`) — *no warning* |
| `react-vendor` chunk | bundled in main | `52.78 kB` (gzip `18.58 kB`) |
| `ui-vendor` chunk | bundled in main | `115.73 kB` (gzip `39.31 kB`) |
| Admin bundle | — | `270.26 kB` (gzip `86.21 kB`) |

### Backend Optimizations
- Replaced unbounded `setTimeout`-based chatbot cache eviction with capped (200 entries) lazy-TTL `Map`.
- Lazy-initialized Gemini SDK so startup does not allocate/warn unnecessarily when offline.
- Added `.lean()` and field projections to read-only queries (`chatbotService`, `reviewService`, `cartService`, `userService`).
- *Live Core Web Vitals (LCP/CLS/INP) and MongoDB Atlas query benchmarks were not measured locally because no live browser/Atlas session was executed.*

---

## 9. Test Execution Results

| Check | Status | Notes |
| :--- | :--- | :--- |
| `BackEnd` `npm audit --audit-level=low` | **PASS** | 0 vulnerabilities |
| `FrontEnd` `npm audit --audit-level=low` | **PASS** | 0 vulnerabilities |
| `Admin` `npm audit --audit-level=low` | **PASS** | 0 vulnerabilities |
| `BackEnd` syntax check (43 files + `npm run check`) | **PASS** | Exit 0 |
| `BackEnd` live HTTP security/validation suite (`verify_all.js`) | **PASS** | 21/21 checks passed (Helmet, CORS 403/200, unauth 401 on admin/user/cart/orders, 404 JSON, chatbot 7-day policy & validation, pincode/newsletter validation, `promoUtils`, `escapeHtml`, `teamMembers`, `sitemap.xml`, no secrets, `dist/index.html` SEO) |
| `FrontEnd` `npm run lint` | **PASS** | 0 errors, 5 pre-existing warnings (`react-refresh` & `Offers.jsx` hook deps) |
| `FrontEnd` `npm run build` | **PASS** | Exit 0, zero chunk-size warnings |
| `Admin` `npm run lint` | **PASS** | 0 errors, 0 warnings |
| `Admin` `npm run build` | **PASS** | Exit 0 |
| Docker image builds (`docker build`) | **BLOCKED** | Docker daemon not running and sandbox denied access to `C:\Users\hp\.docker\config.json` |
| Live MongoDB / Stripe webhook / OAuth / Email E2E | **SKIPPED** | Requires live credentials & staging database (not executed to avoid modifying production data) |
| Live browser visual/responsive QA (mobile/tablet/desktop) | **SKIPPED** | Not executed in this CLI session; CSS breakpoints verified in code |
| GitHub Dependabot live alert inspection | **SKIPPED** | Remote GitHub API not accessible locally |

---

## 10. Remaining Issues & Limitations

1. **CRITICAL (Owner Action):** Revoke and rotate the previously committed Gmail app password (`ieqoqbymehkiacrf`) and audit Git history.
2. **Admin Upload Endpoint:** `Admin/src/Components/AddProduct/AddProduct.jsx` posts to `POST /uploads`, which does not exist in `BackEnd/src/app.js` (only static `GET /uploads` is mounted). Adding an authenticated product image upload endpoint is recommended before using Admin product creation in production.
3. **Admin Login UI:** `Admin` currently has no login screen to obtain a JWT/admin key (`localStorage.getItem('auth-token')` or `'admin-api-key'`). Until added, operators must supply credentials or implement an Admin login view.
4. **AWS Deploy Script Drift:** Reconcile `FrontEnd/deploy-frontend.sh` (`winkandwear-s3-bucket` / `E17LGT9CFW9S88`) vs `deploy/aws-deploy.ps1` (`winkwear-frontend-prod`).
5. **Currency Consistency:** Storefront displays INR (`USD * 85`), while Stripe Checkout charges USD and `chatbotService` references USD (`$XX`). Consider aligning checkout currency/display messaging for Indian shoppers.
6. **Unused Asset Backup:** `FrontEnd/src/Components/Assets_backup` contains 147 unimported files (excluded from Docker build context via `.dockerignore`, left in Git to avoid destructive deletion without approval).
7. **Name Spelling Confirmation:** Confirm whether the second profile in `teamMembers.js` should remain `"Priyanshu Singh"` (as requested) or `"Priyansh Singh"` (as previously listed in Git/README).
8. **Major Upgrades Deferred:** `stripe@23`, `dotenv@18`, `google-auth-library@11`, `eslint@10`, `eslint-plugin-react-hooks@7`.
9. **Unused `package.json` Warning:** `FrontEnd` `Offers.jsx` and context files have 5 minor ESLint warnings (non-blocking).
10. **B2B Recommendations (Future Scope — Not Built):** Keep Wink & Wear positioned as a B2C fashion e-commerce platform. Potential future expansions include a dedicated wholesale enquiry form with MOQ tiers, bulk quote requests, corporate gifting/uniform partnerships, and GST-compliant B2B invoicing.

---

## 11. Files Modified & Created

### Created
- `.github/dependabot.yml`
- `.github/workflows/ci.yml`
- `BackEnd/src/utils/escapeHtml.js`
- `FrontEnd/.dockerignore`
- `FrontEnd/nginx.conf`
- `FrontEnd/src/data/teamMembers.js`
- `MAINTENANCE_REPORT.md`

### Modified
- **Root:** `README.md`
- **BackEnd:** `.env.example`, `Dockerfile`, `package.json`, `package-lock.json`, `src/app.js`, `src/config/env.js`, `src/controllers/chatbotController.js`, `src/controllers/userController.js`, `src/middleware/authMiddleware.js`, `src/middleware/errorHandler.js`, `src/middleware/uploadMiddleware.js`, `src/models/User.js`, `src/routes/paymentRoutes.js`, `src/routes/productRoutes.js`, `src/services/cartService.js`, `src/services/chatbotService.js`, `src/services/newsletterService.js`, `src/services/orderService.js`, `src/services/pincodeService.js`, `src/services/productService.js`, `src/services/reviewService.js`, `src/services/stripeService.js`, `src/services/userService.js`, `src/utils/emailSender.js`
- **FrontEnd:** `Dockerfile`, `index.html`, `package.json`, `package-lock.json`, `vite.config.js`, `public/llms.txt`, `src/config/seoConfig.js`, `src/Pages/About.jsx`, `src/Pages/CSS/About.css`, `src/Pages/Contact.jsx`, `src/Pages/LoginSignup.jsx`, `src/Pages/NotFound.jsx`, `src/Pages/OrderDetails.jsx`, `src/Pages/Orders.jsx`, `src/Pages/PaymentSuccess.jsx`, `src/Pages/PlaceOrder.jsx`, `src/Pages/Product.jsx`, `src/Pages/Products.jsx`, `src/Pages/Profile.jsx`, `src/Pages/ShopCategory.jsx`, `src/Components/CategoryHero/CategoryHero.jsx`, `src/Components/DescriptionBox/DescriptionBox.jsx`, `src/Components/Footer/Footer.jsx`, `src/Components/Navbar/Navbar.jsx`, `src/Components/NewsLetter/NewsLetter.jsx`, `src/Components/ProductDisplay/ProductDisplay.jsx`
- **Admin:** `package.json`, `package-lock.json`, `src/App.jsx`, `src/Components/AddProduct/AddProduct.jsx`, `src/Components/ListProduct/ListProduct.jsx`

---

## 12. Deployment Instructions (Do Not Execute Without Approval)

1. **Rotate secrets & set env vars** in AWS/hosting environment (`NODE_ENV=production`, `MONGODB_URI`, strong random `JWT_SECRET`, `ADMIN_API_KEY`, `EMAIL_USER`, `EMAIL_PASS`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `GOOGLE_CLIENT_ID`, `GOOGLE_GEMINI_API`, `CLIENT_URL`, `VITE_API_FRONTEND_URL`, `VITE_API_BACKEND_URL`).
2. **Backend Docker:**
   ```bash
   docker build -t winkwear-backend:<tag> BackEnd/
   ```
   Verify `GET /health` returns HTTP `200`.
3. **Frontend (S3 + CloudFront OR Docker/Nginx):**
   - Build: `npm ci --prefix FrontEnd && VITE_SITE_URL=https://winkandwear.com npm run build --prefix FrontEnd`
   - Sync `dist/assets/` with `Cache-Control: public, max-age=31536000, immutable` and `dist/index.html` with `Cache-Control: no-cache, no-store, must-revalidate`.
   - Ensure CloudFront custom error responses map `403`/`404` → `/index.html` (`200`) for SPA routing.
   - Invalidate CloudFront cache (`/*`).
4. **Post-deploy validation:**
   ```bash
   node deploy/validate-production.js https://<api-domain> https://winkandwear.com
   ```

---

## 13. Rollback Procedure

1. **Frontend (S3/CloudFront):** Restore the previous versioned S3 object set (or rebuild from previous Git tag/commit `c33948b`) and issue a CloudFront invalidation for `/*`.
2. **Backend (Container/EC2):** Redeploy the prior container image tag (or `git checkout c33948b` and restart the service). No destructive database migrations were introduced; the new `User.role` field defaults safely to `"user"` and is ignored by older code.
3. **Verification:** Re-run `GET /health`, storefront load check, `/sitemap.xml`, and a non-destructive read of `/allproducts`.

---

## 14. Recommended Future Enhancements

- Add an Admin authentication screen and authenticated `POST /api/products/upload` endpoint (or direct S3 presigned uploads).
- Add automated Jest/Vitest + Playwright E2E test suites to CI.
- Add structured analytics events (view_item, add_to_cart, begin_checkout, purchase) with user consent.
- Add low-stock badges, size-level inventory tracking, and abandoned-cart reminder emails.
- Consolidate duplicate `ToastContainer` instances into a single root provider in `App.jsx`.
- Consider future **B2B expansion** (wholesale enquiry portal, bulk order discounts, GST invoicing) as a separate initiative once B2C fundamentals are finalized.
