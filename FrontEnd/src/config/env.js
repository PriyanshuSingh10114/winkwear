/**
 * Centralized public environment configuration for Wink & Wear (FrontEnd).
 *
 * Security notes:
 * - Only non-sensitive VITE_* public values are read here.
 * - Production builds NEVER fall back to localhost.
 */

const stripTrailingSlash = (url = "") => String(url).trim().replace(/\/+$/, "");

export const APP_ENV = import.meta.env.VITE_APP_ENV || (import.meta.env.PROD ? "production" : "development");
export const IS_PRODUCTION = APP_ENV === "production" || import.meta.env.PROD;

// Resolve backend API base URL strictly from environment configuration
const rawApiBase = stripTrailingSlash(import.meta.env.VITE_API_BACKEND_URL || "");
const rawSiteUrl = stripTrailingSlash(
  import.meta.env.VITE_SITE_URL || import.meta.env.VITE_API_FRONTEND_URL || ""
);

export const API_BASE_URL = rawApiBase;
export const SITE_URL = rawSiteUrl || (IS_PRODUCTION ? "https://winkandwear.com" : "http://localhost:5173");
export const GOOGLE_CLIENT_ID = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

export const FEATURE_FLAGS = {
  onlinePaymentsEnabled: String(import.meta.env.VITE_ONLINE_PAYMENTS_ENABLED || "false").toLowerCase() === "true",
  upiQrEnabled: String(import.meta.env.VITE_UPI_QR_ENABLED || "false").toLowerCase() === "true",
};

if (IS_PRODUCTION && !API_BASE_URL) {
  console.error("[CONFIG] Missing VITE_API_BACKEND_URL in production build.");
}
if (IS_PRODUCTION && /^https?:\/\/(localhost|127\.0\.0\.1)\b/i.test(API_BASE_URL)) {
  console.error("[CONFIG] Production build must not target a localhost backend URL.");
}
