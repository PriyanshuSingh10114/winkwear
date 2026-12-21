/**
 * Privacy-respecting Analytics & UTM Attribution Utility for Wink & Wear.
 *
 * - Captures UTM campaign parameters safely into sessionStorage.
 * - Never transmits passwords, tokens, payment details, or PII.
 * - Dispatches events to `window.dataLayer` / `window.gtag` when configured
 *   and respects user consent (`localStorage.getItem('ww_analytics_consent')`).
 */

const UTM_STORAGE_KEY = "ww_utm_attribution";
const CONSENT_STORAGE_KEY = "ww_analytics_consent";

export const captureUtmParams = () => {
  try {
    const params = new URLSearchParams(window.location.search);
    const source = params.get("utm_source");
    const medium = params.get("utm_medium");
    const campaign = params.get("utm_campaign");

    if (source || medium || campaign) {
      const utm = {
        source: (source || "").slice(0, 100),
        medium: (medium || "").slice(0, 100),
        campaign: (campaign || "").slice(0, 100),
        capturedAt: new Date().toISOString(),
      };
      sessionStorage.setItem(UTM_STORAGE_KEY, JSON.stringify(utm));
      return utm;
    }
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
  return getStoredUtm();
};

export const getStoredUtm = () => {
  try {
    const raw = sessionStorage.getItem(UTM_STORAGE_KEY);
    return raw ? JSON.parse(raw) : { source: "", medium: "", campaign: "" };
  } catch {
    return { source: "", medium: "", campaign: "" };
  }
};

export const hasAnalyticsConsent = () => {
  try {
    return localStorage.getItem(CONSENT_STORAGE_KEY) !== "denied";
  } catch {
    return false;
  }
};

const BLOCKED_KEYS = /password|token|secret|card|cvv|email|phone|address|name/i;

const sanitizePayload = (payload = {}) => {
  const clean = {};
  Object.entries(payload).forEach(([key, value]) => {
    if (BLOCKED_KEYS.test(key)) return;
    if (["string", "number", "boolean"].includes(typeof value)) {
      clean[key] = value;
    }
  });
  return clean;
};

export const trackEvent = (eventName, payload = {}) => {
  if (!eventName || !hasAnalyticsConsent()) return;
  try {
    const safeEvent = {
      event: eventName,
      ...sanitizePayload(payload),
      utm: getStoredUtm(),
      path: window.location.pathname,
      timestamp: Date.now(),
    };

    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(safeEvent);
    }
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, sanitizePayload(payload));
    }
  } catch {
    // Non-blocking analytics failure
  }
};
