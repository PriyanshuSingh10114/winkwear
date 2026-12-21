const crypto = require("crypto");
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});

const nodeEnv = String(process.env.NODE_ENV || "development").trim().toLowerCase();
const isProduction = nodeEnv === "production";
const port = Number(process.env.PORT) || 5000;

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`FATAL: Invalid PORT "${process.env.PORT}". Must be an integer between 1 and 65535.`);
}

const onlinePaymentsEnabled =
  String(process.env.ONLINE_PAYMENTS_ENABLED || "false").toLowerCase() === "true";

// Validate critical variables
const errors = [];
const warnings = [];

if (!process.env.MONGODB_URI) {
  if (isProduction) errors.push("MONGODB_URI is required in production.");
  else warnings.push("Missing environment variable MONGODB_URI");
}

let jwtSecret = process.env.JWT_SECRET || "";
if (!jwtSecret) {
  if (isProduction) {
    errors.push("JWT_SECRET is required in production (minimum 32 characters).");
  } else {
    jwtSecret = crypto.randomBytes(32).toString("hex");
    warnings.push("JWT_SECRET is not set. Using an ephemeral runtime secret (tokens reset on restart).");
  }
} else if (isProduction && jwtSecret.length < 32) {
  errors.push("JWT_SECRET must be at least 32 characters in production.");
}

const cashfreeAppId = String(process.env.CASHFREE_APP_ID || "").trim();
const cashfreeSecretKey = String(process.env.CASHFREE_SECRET_KEY || "").trim();
if (onlinePaymentsEnabled && (!cashfreeAppId || !cashfreeSecretKey)) {
  errors.push(
    "ONLINE_PAYMENTS_ENABLED=true requires both CASHFREE_APP_ID and CASHFREE_SECRET_KEY."
  );
}

warnings.forEach((msg) => console.warn(`⚠️ WARNING: ${msg}`));
if (errors.length > 0) {
  throw new Error(`FATAL: Invalid environment configuration:\n- ${errors.join("\n- ")}`);
}

const parseOrigins = (raw = "") =>
  String(raw)
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter((o) => o && o !== "*");

const frontendUrl = String(
  process.env.FRONTEND_URL ||
    process.env.VITE_API_FRONTEND_URL ||
    process.env.CLIENT_URL ||
    (isProduction ? "https://winkandwear.com" : "http://localhost:5173")
)
  .trim()
  .replace(/\/+$/, "");

module.exports = {
  NODE_ENV: nodeEnv,
  IS_PRODUCTION: isProduction,
  PORT: port,
  TRUST_PROXY: process.env.TRUST_PROXY,
  LOG_LEVEL: String(process.env.LOG_LEVEL || (isProduction ? "info" : "debug")).toLowerCase(),
  MONGODB_URI: process.env.MONGODB_URI || "",
  JWT_SECRET: jwtSecret,
  JWT_EXPIRES_IN: String(process.env.JWT_EXPIRES_IN || "7d").trim(),
  ADMIN_API_KEY: process.env.ADMIN_API_KEY || "",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
  FRONTEND_URL: frontendUrl,
  VITE_API_FRONTEND_URL: process.env.VITE_API_FRONTEND_URL || frontendUrl,
  VITE_API_BACKEND_URL: process.env.VITE_API_BACKEND_URL || "",
  ADMIN_URL: process.env.ADMIN_URL || "",
  CORS_ORIGINS: parseOrigins(process.env.CORS_ORIGINS || ""),
  EMAIL_USER: process.env.EMAIL_USER || "",
  EMAIL_PASS: process.env.EMAIL_PASS || "",
  GOOGLE_GEMINI_API: process.env.GOOGLE_GEMINI_API || "",
  AWS_REGION: process.env.AWS_REGION || "ap-south-1",
  S3_BUCKET_MEDIA: process.env.S3_BUCKET_MEDIA || "",
  CLOUDFRONT_URL: process.env.CLOUDFRONT_URL || "",
  CLIENT_URL: process.env.CLIENT_URL || frontendUrl,
  // Payment Feature Flags & Cashfree (disabled safely when credentials are absent)
  ONLINE_PAYMENTS_ENABLED: onlinePaymentsEnabled,
  CASHFREE_APP_ID: cashfreeAppId,
  CASHFREE_SECRET_KEY: cashfreeSecretKey,
  CASHFREE_ENV: String(process.env.CASHFREE_ENV || "sandbox").toLowerCase(),
  CASHFREE_API_VERSION: process.env.CASHFREE_API_VERSION || "2025-01-01",
  CASHFREE_WEBHOOK_URL: process.env.CASHFREE_WEBHOOK_URL || "",
  CASHFREE_RETURN_URL: process.env.CASHFREE_RETURN_URL || "",
  CASHFREE_UPI_QR_ENABLED:
    String(process.env.CASHFREE_UPI_QR_ENABLED || "false").toLowerCase() === "true",
};
