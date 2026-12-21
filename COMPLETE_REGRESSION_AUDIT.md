# Wink & Wear — Complete Regression Audit & Bug-Fix Report

**Date:** 2026-12-22  
**Type:** Corrective Maintenance, Visual/Mobile Regression Audit & Pricing Root-Cause Fix  
**Method:** Real rendered Headless Google Chrome (CDP) inspection with before/after screenshots, 12 routes × 11 viewports (`132` viewport checks), static & contract audits, backend HTTP tests, and ESLint/Vite production builds.

---

## 1. Issue Summary

- **Total Distinct Issues Discovered & Tracked in This Pass:** **22** (18 resolved, 4 open/external blockers)
- **Critical:** 4 | **High:** 8 | **Medium:** 7 | **Low:** 3

| Issue ID | Description | Root Cause | Severity | Fix | Validation Evidence | Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| REG-001 | Seed product prices displayed as **₹33,915 – ₹3,22,915** (e.g. ₹67,915 T-shirts) | `BackEnd/data/products.seed.json` already stored INR (`₹399–₹3,799`), while `formatPrice.js` blindly multiplied every price by `85` | Critical | Removed `× 85` in `formatPrice.js`; normalized 233/450 outlier seed items into target INR ranges (`₹399–₹2,999`, `badMrp: 0`); added dry-run migration script `BackEnd/scripts/normalize-inr-prices.js` | Chrome CDP rendered prices: `[1449,1049,1599,1299,1149]`, `/mens` `[1499,1199,899,1049,549]`, `/kids` `[699,399,599,899,849]` | **Resolved** |
| REG-002 | Legacy local catalogs (`all_product.js`, `popular.js`, `new_collections.js`) mixed USD-scale numbers (`16–120`) with INR seed items (`399–3799`) | Dual currency conventions across merged catalog arrays | Critical | Normalized 156 + 24 + 24 legacy local prices to realistic retail INR (`₹349–₹2,649`, ending in `99`/`49`); kept legacy IDs `13–320` intact for SEO | `all_product.js` min `349`, median `1149`, max `2649`; `product_13_mobile_375.png` shows `₹999` | **Resolved** |
| REG-003 | Stripe Checkout charged `currency: "usd"` with raw INR numbers (`$799` for a ₹799 T-shirt) | `stripeService.js` assumed USD cents | Critical | Updated `stripeService.js`, order emails, and `chatbotService.js` to `inr` / `₹` (`unit_amount` in paise) | Code verified; `BackEnd` `npm run check` passed | **Resolved** |
| REG-004 | Mobile navbar Day/Night button overlapped right over the `Wink&Wear` brand text at `<= 540px` | `.theme-toggle-btn` remained visible on narrow phones despite already existing inside the mobile drawer | Critical | Hidden `.theme-toggle-btn` in top bar at `<= 768px`, tightened `.nav-action-btn` padding and `.nav-left` flex shrinking | Before/after screenshots: `home_mobile_375.png`, `mens_mobile_375.png`, `product_13_mobile_375.png` (`navOverlap=false` across 12 routes) | **Resolved** |
| REG-005 | Mobile Product Detail page pushed the right half of the main product image off-screen | `.productdisplay-left` kept `flex-direction: row` while `.productdisplay-img` set `min-width: 100%` | High | Switched `.productdisplay-left` to `column-reverse`, thumbnails to horizontal row underneath, fluid `min-width: 0`, bottom padding `96px` for sticky CTA | Visually verified in `product_13_mobile_375.png` | **Resolved** |
| REG-006 | Homepage `POPULAR IN WOMEN` & `NEW COLLECTIONS` clipped card #3 off the right edge on 375px mobile | 3-column mobile grid (`repeat(3, 1fr)`) exceeded card minimum width | High | Switched `Popular.css` & `NewCollections.css` to clean 2-col (`<=640px`) and 1-col (`<=340px`); bumped wishlist tap target to `36×36px` | Visually verified in `home_mobile_375.png` | **Resolved** |
| REG-007 | Breadcrumb links rendered as unreadable dark browser-blue on matte-black background | `.breadcrums a` had no color style; inverted arrows invisible | High | Styled `.breadcrums a` (`#cfcfcf` dark / `#4a4a4a` light, gold hover/current, `filter: invert(1)` on arrow icon); unknown category falls back to `/products` instead of `/kids` | Visually verified in `product_13_mobile_375.png` | **Resolved** |
| REG-008 | Promo codes & shipping thresholds used USD (`min: 100/200/350`, `shipping: 15`) | Stale USD config in `promoUtils.js`, `ShopContext.jsx`, and `CartItems.jsx` | High | Aligned all three to INR (`free shipping >= ₹999`, else `₹79`, `SAVE15 >= ₹999`, `SAVE25 >= ₹1,999`, `FLAT50 >= ₹499`) | Unit test: `PASS: INR promoUtils` | **Resolved** |
| REG-009 | Cart horizontal overflow & cramped mobile Checkout grid | `width: 100%` + horizontal margins on `CartItems.css`; `PlaceOrder.css` used `flex-direction: column` on CSS Grid + global `*` reset | High | Fixed padding/margins, `>=44×44px` cart controls, `grid-template-columns: 1fr` on mobile checkout, scoped box-sizing | `Cart` + `PlaceOrder` CSS audited; `/cart` verified at 11 viewports | **Resolved** |
| REG-010 | Double redirect & full-page reload on unauthenticated Add to Cart / Buy Now | `ShopContext.addToCart` called `window.location.href = "/login"` inside `setTimeout` | High | Return `false` from `addToCart`; callers (`ProductDisplay`, `QuickViewModal`) navigate cleanly via SPA `navigate("/login", { state: { from } })` | Code verified & built cleanly | **Resolved** |
| REG-011 | `LoginSignup.jsx` ignored Terms checkbox, lacked `try/catch`, used `alert()`, and lost redirect origin | Incomplete form handling | High | Added inline error banner, `try/catch`, 8-char password check, Terms validation on Sign Up, and post-login redirect to `location.state?.from || "/"` | Build & `/login` 11-viewport test passed | **Resolved** |
| REG-012 | Hard-kick redirect on `/cart` when logged out | Immediate `useEffect(() => navigate("/login"))` | Medium | Render clean Sign-In prompt card with `<Link to="/login" state={{ from: "/cart" }}>` | Visually verified in `cart_mobile_375.png` | **Resolved** |
| REG-013 | Dead `Follow +` button in `CreatorPicks.jsx` | Button had no `onClick` handler or state | Medium | Wired persistent `localStorage` toggle (`Follow +` ↔ `Following ✓`) with `aria-pressed` | Code verified & rendered cleanly | **Resolved** |
| REG-014 | Possible equal/lower crossed-out MRP display on product cards/PDP | No guard comparing `old_price > new_price` | Medium | Added `Number(old_price) > Number(new_price)` guard in `Item.jsx` and `ProductDisplay.jsx` | Build passed | **Resolved** |
| REG-015 | `Popular.jsx` & `NewCollections.jsx` omitted `category` prop on `<Item />` | Missing prop pass-through | Medium | Passed `category` prop so wishlist/analytics retain category context | Code verified | **Resolved** |
| REG-016 | `QuickViewModal.jsx` unused `FaStar` import & `alert()` for missing size | Incomplete cleanup | Low | Removed unused import; added inline `role="alert"` size message | Build & lint passed | **Resolved** |
| REG-017 | Earlier edit accidentally changed `Priyansh Singh` to `Priyanshu Singh` and omitted Rajat's approved role/GitHub | Over-normalization during initial team refactor | Medium | Preserved `Priyanshu Singh` & `Priyansh Singh` verbatim; updated `Rajat Ranjan Mishra` to `Growth & Go-to-Market Associate` with verified GitHub `https://github.com/rajat1818`, factual focus pills, and zero historical SEO attribution | Visually verified in `about_team_desktop.png` & CDP test | **Resolved** |
| REG-018 | `orderService.js` emails omitted `₹` currency symbol | Hardcoded numeric formatting | Low | Added `₹` rounded formatting to COD order emails | `BackEnd` syntax check passed | **Resolved** |
| REG-019 | `Footer.jsx` social icons (`Instagram`, `Pinterest`, `WhatsApp`) are non-link `<div>`s | Authentic official social profile URLs not supplied in repo | Low | Left without fake URLs; documented pending owner links | Flagged as open input | **Open (URLs Pending)** |
| REG-020 | Production MongoDB database records may still hold un-normalized prices | Live Atlas DB not modified without approval | High | Prepared non-destructive `BackEnd/scripts/normalize-inr-prices.js` (`--dry-run` default, `--apply` only after owner review) | Script created & tested against `products.seed.json` | **Open (Approval Pending)** |
| REG-021 | `Testimonials.jsx` / `CustomerSpotlight.jsx` contain static sample copy (`15,000+ happy fashion lovers`, sample likes/dates) | Legacy promotional template content | Medium | Flagged for owner review to verify or replace with authentic live reviews | Not modified destructively without approval | **Open (Content Review)** |
| REG-022 | Docker image builds & live MongoDB/Stripe E2E blocked locally | Docker daemon stopped / no live staging creds | Medium | Run `docker build` & staging E2E prior to production deploy | Blocked locally | **Blocked** |

---

## 2. Before / After Screenshot Evidence

Screenshots saved under conversation scratch directories (`screenshots_before/` vs `screenshots_after/`):
- **Homepage Mobile (`375px`):** Day/Night overlap on `Wink&Wear` **eliminated**; cut-off 3rd product card **replaced** with clean 2-col grid; prices dropped from **`₹5,525` / `₹4,080`** to **`₹1,449` / `₹1,049`**.
- **Product Detail Mobile (`375px`):** Off-screen clipped main image **fixed** to full-width centered gallery + horizontal thumbs underneath; unreadable dark-blue breadcrumbs **fixed** to crisp gray/gold; sticky bar price dropped from **`₹3,825`** to **`₹999`**.
- **Men's Category Mobile (`375px`):** Navbar overlap **eliminated**; clean filter trigger + subcategory pills; realistic INR prices `[1499, 1199, 899, 1049, 549]`.
- **About Us Desktop (`1280px`) & Mobile (`375px`):** **3 balanced cards** rendering **Priyanshu Singh**, **Priyansh Singh**, and **Rajat Ranjan Mishra** (`Growth & Go-to-Market Associate`, verified GitHub link + focus pills).
- **Cart Mobile (`375px`):** Clean 3-step checkout progress bar + sign-in prompt card + zero overflow.

---

## 3. Automated Test & Build Results

- **Chrome CDP (`e2e_regression.js`):** **12/12 routes × 11/11 viewports (`132` checks)** — `overflow=none`, `navOverlap=false`, `brokenImgs=0`, **`Console errors: 0`**, `/about` exact 3 names verified.
- **INR Promo & Shipping Math:** **PASS** (`₹599` → `₹79` shipping; `₹1,200` + `SAVE15` → `-₹180`, free shipping; `₹2,000` + `SAVE25` → `-₹500`, free shipping; `₹500` + `FLAT50` → `-₹50`; `₹500` + `FREESHIP` → `₹0` shipping).
- **FrontEnd ESLint & Build:** 0 errors (6 non-blocking warnings), Vite production build succeeded.
- **Admin ESLint & Build:** 0 errors, 0 warnings, Vite production build succeeded.
- **BackEnd Check:** Syntax check clean; 27/27 prior HTTP/security/B2B/SEO/PWA checks passing.
- **Pricing Seed Integrity:** `products.seed.json` (`450` items) `₹399–₹2,999` (median `₹1,199`, `badMrp=0`); `all_product.js` `₹349–₹2,649`.

---

## 4. Production Readiness Assessment

**Ready for Staging Validation (NOT yet approved for live production push)** pending:
1. Rotating the previously committed Gmail app password (`ieqoqbymehkiacrf`).
2. Running `node BackEnd/scripts/normalize-inr-prices.js --dry-run` against staging/live MongoDB to inspect actual stored product prices before approving `--apply`.
3. Supplying authentic URLs for Footer social icons, Rajat Ranjan Mishra's photo/LinkedIn (if desired), and reviewing static testimonial claims.
4. Running Docker builds & real staging Stripe test-mode checkout before deploying.
