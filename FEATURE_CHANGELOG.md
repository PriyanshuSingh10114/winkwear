# Wink & Wear — Feature Changelog (2.0)

## Added
- **B2B / Bulk Orders Capability:**
  - New MongoDB model `BackEnd/src/models/BusinessEnquiry.js` with pipeline statuses (`New`, `Contacted`, `Qualified`, `Negotiation`, `Converted`, `Closed`).
  - Public rate-limited & honeypot-protected `POST /api/business-enquiries` plus admin-protected `GET /api/business-enquiries` and `PUT /api/business-enquiries/:id/status`.
  - Responsive storefront page `FrontEnd/src/Pages/BusinessEnquiries.jsx` (`/business-enquiries`), linked from Footer & Contact, indexed in `sitemap.xml`, `robots.txt`, and `llms.txt`.
  - Admin panel `BusinessEnquiries` manager & session-only Admin API key unlock bar.
- **Authenticated Product Upload Endpoint:** `POST /api/products/upload` (`requireAdmin` + validated image-only Multer uploads).
- **Customer Experience Enhancements:**
  - Persistent cart in `localStorage` (`ww_cart_v1`) in `ShopContext.jsx`.
  - Recently Viewed products helper & shelf (`src/utils/recentlyViewed.js`, `Components/RecentlyViewed/`) rendered on PDPs.
  - Back-to-Top accessible button (`Components/BackToTop/`).
  - Native Web Share / Clipboard + WhatsApp share buttons on `ProductDisplay.jsx`.
  - Clear 7-day return & exchange note on PDPs.
  - 3-step Checkout Progress Indicator (`Components/CheckoutSteps/`) across Cart, PlaceOrder, and PaymentSuccess.
  - Explicit marketing consent checkbox on `NewsLetter.jsx`.
  - Working controlled Contact form with `mailto:` dispatch on `Contact.jsx`.
- **Analytics & UTM Attribution:** Privacy-respecting `src/utils/analytics.js` tracking product views, wishlist adds, cart adds, checkout initiation, verified purchases, product shares, newsletter opt-ins, and B2B submissions without sending PII/passwords/payment data.
- **Safe Progressive Web App (PWA):** `public/manifest.json`, `public/offline.html`, minimal network-first `public/sw.js` (excludes APIs/auth/checkout), theme-color & `viewport-fit=cover`.
- **Automation & Maintenance:** `.github/dependabot.yml`, `.github/workflows/ci.yml`, `FrontEnd/nginx.conf`, `FrontEnd/.dockerignore`, and `BackEnd/src/utils/escapeHtml.js`.

## Changed
- **About Us:** Rebuilt around reusable `FrontEnd/src/data/teamMembers.js` rendering exactly 3 profiles (Priyanshu Singh, Priyansh Singh, Rajat Ranjan Mishra — Growth & Go-to-Market Associate) in a responsive 3/2/1 card grid. Removed the previously listed extra team profile.
- **Mobile Responsiveness:** Fixed horizontal overflow in `CartItems.css`, `PlaceOrder.css`, `ShopCategory.css`, `ProductDisplay.css`, `Navbar.css`, `Chatbot.css`, and `CreatorPicks.css`. Switched mobile product grid to clean 2-col (1-col at `<=340px`).
- **SEO:** Locked canonical `SITE_URL`, fixed `Product.jsx` JSON-LD INR conversion, added default canonical/OG tags to `index.html`, added `/business-enquiries` and `/products` discovery links.
- **Security:** Hardened CORS, JWT expiration, Helmet, rate limiting, Multer upload restrictions, TLS verification, server-side COD pricing, duplicate COD order guard, and HTML escaping.
- **Performance:** Added Vite `manualChunks` splitting (`react-vendor`, `ui-vendor`), removing >500 kB chunk warning.

## Removed
- Hardcoded Gmail credentials and weak fallback `JWT_SECRET`.
- Unused backend deps (`@langchain/community`, `@langchain/core`, `@langchain/google-genai`, `langchain`, `razorpay`, direct `mongodb`) and unused frontend deps (`@stripe/react-stripe-js`, `@stripe/stripe-js`, `@tailwindcss/postcss`, `autoprefixer`, `postcss`, `sharp`).
- Dangerous global `* { margin: 0; padding: 0; }` CSS reset from `PlaceOrder.css`.
- Duplicate Stripe `/webhook` route registration in `paymentRoutes.js`.
- Previously listed extra team profile from About Us & docs.
