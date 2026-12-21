const crypto = require("crypto");
const env = require("../config/env");

const isCashfreeConfigured = () => {
  return Boolean(
    env.CASHFREE_APP_ID &&
      env.CASHFREE_SECRET_KEY &&
      String(env.CASHFREE_APP_ID).trim() &&
      String(env.CASHFREE_SECRET_KEY).trim()
  );
};

const getPaymentCapabilities = () => {
  const cashfreeEnabled = isCashfreeConfigured();
  return {
    success: true,
    codAvailable: true,
    cashfreeEnabled,
    upiQrEnabled: cashfreeEnabled && Boolean(env.CASHFREE_UPI_QR_ENABLED),
    environment: env.CASHFREE_ENV === "production" ? "production" : "sandbox",
    apiVersion: env.CASHFREE_API_VERSION || "2025-01-01",
  };
};

/**
 * Verifies Cashfree 2025-01-01 webhook HMAC-SHA256 signature against raw body.
 * signedPayload = x-webhook-timestamp + rawBody
 * Signature = Base64(HMAC-SHA256(signedPayload, CASHFREE_SECRET_KEY))
 */
const verifyWebhookSignature = ({ signature, timestamp, rawBody }) => {
  if (!isCashfreeConfigured()) {
    return { valid: false, reason: "Cashfree is not configured" };
  }
  if (!signature || !timestamp || typeof rawBody !== "string") {
    return { valid: false, reason: "Missing webhook headers or raw body" };
  }

  const computed = crypto
    .createHmac("sha256", env.CASHFREE_SECRET_KEY)
    .update(`${timestamp}${rawBody}`)
    .digest("base64");

  const a = Buffer.from(computed, "utf8");
  const b = Buffer.from(String(signature), "utf8");
  if (a.length !== b.length) {
    return { valid: false, reason: "Signature mismatch" };
  }

  const ok = crypto.timingSafeEqual(a, b);
  return ok ? { valid: true } : { valid: false, reason: "Signature mismatch" };
};

module.exports = {
  isCashfreeConfigured,
  getPaymentCapabilities,
  verifyWebhookSignature,
};
