# Wink & Wear — Performance Report

**Date:** 2026-12-22  
**Measurement Method:** Vite 6.4.6 production build output (`vite build`).

> Live Lighthouse / CrUX Core Web Vitals (`LCP`, `INP`, `CLS`) were **not** executed against the live production domain in this session. No unmeasured CWV scores are claimed.

---

## 1. FrontEnd Production Bundle Sizes

| Chunk | Initial Baseline | Phase 1 (Chunk Split) | Phase 2 (2.0 Features) |
| :--- | :--- | :--- | :--- |
| Main entry JS | `506.15 kB` (gzip `164.02 kB`) — *warning* | `336.80 kB` (gzip `105.08 kB`) | `345.07 kB` (gzip `107.90 kB`) — *no warning* |
| `react-vendor` | bundled in main | `52.78 kB` (gzip `18.58 kB`) | `52.78 kB` (gzip `18.58 kB`) |
| `ui-vendor` | bundled in main | `115.73 kB` (gzip `39.31 kB`) | `115.73 kB` (gzip `39.31 kB`) |
| `BusinessEnquiries` (lazy) | — | — | `7.32 kB` (gzip `2.34 kB`) |
| `Product` (lazy) | `23.02 kB` (gzip `7.89 kB`) | `23.10 kB` (gzip `7.92 kB`) | `25.22 kB` (gzip `8.64 kB`) |
| `CheckoutSteps` (lazy) | — | — | `0.64 kB` (gzip `0.39 kB`) |
| Main CSS | `69.19 kB` (gzip `12.44 kB`) | `69.19 kB` (gzip `12.44 kB`) | `69.99 kB` (gzip `12.63 kB`) |
| Admin JS bundle | `270.26 kB` (gzip `86.21 kB`) | `270.26 kB` (gzip `86.21 kB`) | `275.62 kB` (gzip `87.72 kB`) |
| FrontEnd Build Time | `2.19s` | `10.04s` (cold) | `2.16s` |
| Admin Build Time | `1.12s` | `1.12s` | `1.11s` |

---

## 2. Optimizations Implemented
- **Route-level Code Splitting:** All secondary pages (including new `/business-enquiries`) are lazy-loaded via `React.lazy`.
- **Vendor Chunk Splitting:** `react-vendor` and `ui-vendor` cached separately across deploys (`FrontEnd/vite.config.js`).
- **Asset Caching:** Nginx & S3 guidance set `max-age=31536000, immutable` on `/assets/*` and `no-cache, no-store, must-revalidate` on `/index.html` and `/sw.js`.
- **Gzip Compression:** Enabled in both Express (`compression`) and Nginx (`FrontEnd/nginx.conf`).
- **Backend Memory & Query Efficiency:** Capped chatbot cache (200 entries, lazy TTL), lazy Gemini client initialization, `.lean()` + `.select()` projections on read queries, and 5 s outbound timeout on pincode API.
- **Image Exclusion from Docker Context:** Excluded `src/Components/Assets_backup` (147 unused files) via `FrontEnd/.dockerignore`.

---

## 3. Recommended Next Measurements (On Staging/Live)
- Run Lighthouse Mobile & Desktop against `https://winkandwear.com` to record baseline LCP (`<=2.5s`), INP (`<=200ms`), and CLS (`<=0.1`).
- Inspect Google Search Console Core Web Vitals field data monthly.
- Consider serving responsive `srcset` widths for hero banners if mobile LCP exceeds 2.5 s.
