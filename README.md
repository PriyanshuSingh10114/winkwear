# Wink & Wear — E-Commerce Platform

**Live Storefront:** https://winkandwear.com/

Wink & Wear is a full-stack **MERN** e-commerce platform for Men's, Women's, and Kids' fashion apparel, featuring dual dark/light theming, Stripe Hosted Checkout, Cash on Delivery (COD), and **Winkie**, a Google Gemini powered shopping assistant.

---

## Architecture

This repository is a three-package monorepo:

```text
WinkWear/
├── FrontEnd/               # React 19 + Vite 6 + React Router 7 storefront
│   ├── public/             # robots.txt, sitemap.xml, llms.txt, _redirects
│   ├── src/
│   │   ├── Components/     # Reusable UI, SEO, Chatbot, Cart, Product views
│   │   ├── Context/        # ShopContext, WishlistContext, ThemeContext
│   │   ├── Pages/          # Route-level pages (lazy-loaded)
│   │   ├── config/         # Centralized SEO configuration
│   │   ├── data/           # Reusable data modules (e.g., teamMembers.js)
│   │   └── utils/          # Currency formatting (USD -> INR) & URL slugify
│   ├── Dockerfile          # Multi-stage production build (Node 20 -> Nginx)
│   └── nginx.conf          # SPA routing, security headers & cache policies
├── BackEnd/                # Node.js >=20 + Express 5 + Mongoose 9 REST API
│   ├── src/
│   │   ├── config/         # Environment, MongoDB connection, Stripe client
│   │   ├── controllers/    # HTTP request/response layer
│   │   ├── middleware/     # JWT/Admin auth, Multer uploads, error handling
│   │   ├── models/         # User, Product, Order, Review schemas
│   │   ├── routes/         # Express route modules
│   │   ├── services/       # Business logic & external integrations
│   │   └── utils/          # Email sender, promo totals, HTML escaping
│   ├── data/               # Product seed data
│   ├── scripts/            # Catalog generator & seeding scripts
│   └── Dockerfile          # Multi-stage non-root production image (Node 20)
├── Admin/                  # React 19 + Vite 6 admin interface
├── deploy/                 # AWS deployment helper (PowerShell) & validator
├── docs/                   # Additional documentation (product seeding)
├── .github/
│   ├── dependabot.yml      # Weekly grouped dependency checks
│   └── workflows/ci.yml    # Lint, syntax, build & audit CI workflow
└── MAINTENANCE_REPORT.md   # Production audit & upgrade report
```

---

## Tech Stack

- **FrontEnd:** React 19.3, React Router 7.18, Vite 6.4, Tailwind CSS 4.3 (`@tailwindcss/vite`), `react-helmet-async`, Axios, React Toastify, React Icons
- **BackEnd:** Node.js `>=20`, Express 5.2, Mongoose 9.13 (MongoDB Atlas), Helmet 9, `express-rate-limit` 8, CORS, Compression, JWT, `bcryptjs`, Multer 2.5, Nodemailer 10.6, Stripe 22.2, `@google/generative-ai`, `google-auth-library`
- **Admin:** React 19.3, React Router 7.18, Vite 6.4
- **Infrastructure:** Docker, Nginx, AWS (S3, CloudFront, EC2/App Runner compatible), GitHub Actions & Dependabot

---

## Key Features

- **Product Catalog & Discovery:** Men, Women, Kids, and All Products views with subcategory routes, season/style/occasion filters, sorting, search overlay, wishlist, and quick view.
- **SEO & Structured Data:** Dynamic page titles, meta descriptions, canonical URLs, Open Graph/Twitter cards, Organization/WebSite/Product/BreadcrumbList/FAQPage JSON-LD, `robots.txt`, dynamic `/sitemap.xml`, and static fallback sitemap.
- **Authentication:** Email/password signup & login (`bcryptjs` hashing, expiring 7-day JWT tokens) and Google Sign-In (`google-auth-library`).
- **Checkout & Orders:** Server-side price & promo code recalculation (`SAVE15`, `SAVE25`, `FLAT50`, `FREESHIP`, `BLACKFRIDAY`), Stripe Hosted Checkout with verified raw-body webhook handling, COD orders, pincode lookup, order tracking, and cancellation for `Placed`/`Processing` orders.
- **AI Shopping Assistant (Winkie):** Fast-path policy answers (7-day return & exchange policy, `support@winkandwear.com`) backed by Google Gemini (`gemini-2.5-flash`) with bounded caching.
- **Security Controls:** Helmet headers, strict CORS allowlist, per-route rate limiting, admin RBAC middleware (`requireAdmin`), validated image-only Multer uploads (max 5 MB, UUID filenames), HTML-escaped emails, and zero hardcoded secrets.

---

## Core API Endpoints

| Endpoint | Method | Description | Auth |
| :--- | :--- | :--- | :--- |
| `/health` | GET | Service health check | Public |
| `/allproducts` | GET | Product catalog (supports `category`, `available`, `page`, `limit`) | Public |
| `/newcollection` | GET | Latest 8 available products | Public |
| `/popularinwomen` | GET | Latest 4 women's products | Public |
| `/addproduct` | POST | Create a product | Admin |
| `/removeproduct` | POST | Delete a product by numeric `id` | Admin |
| `/signup` | POST | Register user & return 7-day JWT | Public (rate-limited) |
| `/login` | POST | Authenticate user & return 7-day JWT | Public (rate-limited) |
| `/auth/google` | POST | Google OAuth ID token login | Public (rate-limited) |
| `/user/profile` | GET / PUT | Read or update user profile | User JWT |
| `/user/avatar` | POST | Upload profile image (JPG/PNG/WebP/GIF, max 5 MB) | User JWT |
| `/addtocart`, `/removefromcart`, `/getcart` | POST | Cart state endpoints | User JWT |
| `/api/orders/placeorder` | POST | Place COD order (server-side pricing) | User JWT |
| `/api/orders/myorders` | GET | List authenticated user's orders | User JWT |
| `/api/orders/:id` | GET | Retrieve single order owned by user | User JWT |
| `/api/orders/:id/payment-status` | GET | Poll order payment status | User JWT |
| `/api/orders/cancel/:id` | PUT | Cancel `Placed` or `Processing` order | User JWT |
| `/api/payment/create-checkout-session` | POST | Create Stripe Hosted Checkout session | User JWT |
| `/api/payment/webhook` | POST | Verified Stripe webhook (raw JSON body) | Stripe Signature |
| `/reviews/:productId`, `/rating/:productId` | GET | Fetch product reviews & rating aggregate | Public |
| `/addreview` | POST | Submit product review | User JWT |
| `/subscribe` | POST | Newsletter subscription email | Public (rate-limited) |
| `/api/pincode/:pincode` | GET | Indian 6-digit pincode lookup | Public |
| `/api/chatbot/chat` | POST | Chat with Winkie AI assistant | Public (rate-limited) |
| `/sitemap.xml`, `/robots.txt` | GET | Dynamic sitemap & crawler instructions | Public |

---

## Local Development Setup

### Prerequisites
- Node.js `>=20.0.0` and npm
- MongoDB Atlas (or local MongoDB instance)
- Optional keys for Stripe, Google OAuth, Google Gemini, and Gmail/SMTP

### 1. Install Dependencies
```bash
npm install --prefix BackEnd
npm install --prefix FrontEnd
npm install --prefix Admin
```

### 2. Configure Environment Variables
Copy each `.env.example` to `.env` and fill in your values (never commit `.env` files):

- `BackEnd/.env` — see [BackEnd/.env.example](BackEnd/.env.example)
- `FrontEnd/.env` — see [FrontEnd/.env.example](FrontEnd/.env.example)
- `Admin/.env` — see [Admin/.env.example](Admin/.env.example)

> **Important:** In production (`NODE_ENV=production`), `MONGODB_URI` and `JWT_SECRET` are required. Do not deploy with weak or default secrets.

### 3. Run Services
```bash
npm start --prefix BackEnd      # Runs on PORT (default 5000)
npm run dev --prefix FrontEnd   # Runs on http://localhost:5173
npm run dev --prefix Admin      # Runs on http://localhost:3000
```

### 4. Lint, Check & Build
```bash
npm run check --prefix BackEnd
npm run lint --prefix FrontEnd && npm run build --prefix FrontEnd
npm run lint --prefix Admin && npm run build --prefix Admin
```

---

## Deployment & Maintenance

- **Frontend Container:** Multi-stage Docker build serving `dist/` via Nginx with SPA fallback, gzip, cache headers, and basic security headers (`FrontEnd/Dockerfile`, `FrontEnd/nginx.conf`).
- **Backend Container:** Multi-stage Node 20 Alpine image running as non-root `nodejs` user with `/health` healthcheck (`BackEnd/Dockerfile`).
- **AWS Helpers:** See `FrontEnd/deploy-frontend.sh`, `deploy/aws-deploy.ps1`, and `deploy/validate-production.js`. Verify S3 bucket names and CloudFront distribution IDs before running (see [MAINTENANCE_REPORT.md](MAINTENANCE_REPORT.md) for current discrepancies).
- **Automated Maintenance:**
  - `.github/dependabot.yml` checks npm (`BackEnd`, `FrontEnd`, `Admin`), Dockerfiles, and GitHub Actions weekly every Monday.
  - `.github/workflows/ci.yml` runs syntax checks, ESLint, production builds, and `npm audit --audit-level=high` on pushes and PRs to `main`.

---

## Documentation & Reports
- [ISSUE_RESOLUTION_REPORT.md](ISSUE_RESOLUTION_REPORT.md)
- [MOBILE_RESPONSIVENESS_REPORT.md](MOBILE_RESPONSIVENESS_REPORT.md)
- [SECURITY_AUDIT.md](SECURITY_AUDIT.md)
- [PERFORMANCE_REPORT.md](PERFORMANCE_REPORT.md)
- [FEATURE_CHANGELOG.md](FEATURE_CHANGELOG.md)
- [GROWTH_STRATEGY.md](GROWTH_STRATEGY.md)
- [TEST_REPORT.md](TEST_REPORT.md)
- [DEPLOYMENT_GUIDE.md](DEPLOYMENT_GUIDE.md)
- [MAINTENANCE_REPORT.md](MAINTENANCE_REPORT.md)

## Team

- **Priyanshu Singh** — Lead Developer / Visionary ([GitHub](https://github.com/PriyanshuSingh10114))
- **Priyanshu Singh** — Frontend Developer / Logic Analyzer ([GitHub](https://github.com/priyanshsingh11)) *(Note: previously listed as "Priyansh Singh" in earlier repo history; please confirm preferred public spelling.)*
- **Rajat Ranjan Mishra** — Team Member *(profile details pending confirmation)*
