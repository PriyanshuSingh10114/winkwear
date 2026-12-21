const crypto = require("crypto");
const path = require("path");
require("dotenv").config({
  path: path.resolve(__dirname, "../../.env"),
});

const isProduction = process.env.NODE_ENV === "production";

const requiredVars = isProduction ? ["MONGODB_URI", "JWT_SECRET"] : ["MONGODB_URI"];

requiredVars.forEach((key) => {
  if (!process.env[key]) {
    console.warn(`⚠️ WARNING: Missing environment variable ${key}`);
  }
});

let jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  if (isProduction) {
    throw new Error("FATAL: JWT_SECRET must be set in production environment.");
  }
  jwtSecret = crypto.randomBytes(32).toString("hex");
  console.warn(
    "⚠️ WARNING: JWT_SECRET is not set. Using an ephemeral runtime secret (tokens reset on restart)."
  );
}

module.exports = {
  NODE_ENV: process.env.NODE_ENV || "development",
  IS_PRODUCTION: isProduction,
  PORT: Number(process.env.PORT) || 5000,
  TRUST_PROXY: process.env.TRUST_PROXY,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_SECRET: jwtSecret,
  ADMIN_API_KEY: process.env.ADMIN_API_KEY || "",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  VITE_API_FRONTEND_URL: process.env.VITE_API_FRONTEND_URL,
  VITE_API_BACKEND_URL: process.env.VITE_API_BACKEND_URL || "",
  ADMIN_URL: process.env.ADMIN_URL || "",
  EMAIL_USER: process.env.EMAIL_USER || "",
  EMAIL_PASS: process.env.EMAIL_PASS || "",
  GOOGLE_GEMINI_API: process.env.GOOGLE_GEMINI_API,
  AWS_REGION: process.env.AWS_REGION || "ap-south-1",
  S3_BUCKET_MEDIA: process.env.S3_BUCKET_MEDIA,
  CLOUDFRONT_URL: process.env.CLOUDFRONT_URL,
  CLIENT_URL:
    process.env.CLIENT_URL ||
    process.env.VITE_API_FRONTEND_URL ||
    "http://localhost:5173",
  // Cashfree Payment Gateway (optional — disabled until configured)
  CASHFREE_APP_ID: process.env.CASHFREE_APP_ID || "",
  CASHFREE_SECRET_KEY: process.env.CASHFREE_SECRET_KEY || "",
  CASHFREE_ENV: (process.env.CASHFREE_ENV || "sandbox").toLowerCase(),
  CASHFREE_API_VERSION: process.env.CASHFREE_API_VERSION || "2025-01-01",
  CASHFREE_WEBHOOK_URL: process.env.CASHFREE_WEBHOOK_URL || "",
  CASHFREE_RETURN_URL: process.env.CASHFREE_RETURN_URL || "",
  CASHFREE_UPI_QR_ENABLED:
    String(process.env.CASHFREE_UPI_QR_ENABLED || "false").toLowerCase() === "true",
};
