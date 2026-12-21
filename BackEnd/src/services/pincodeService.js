const axios = require("axios");

const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;
const REQUEST_TIMEOUT_MS = 5000;
const cache = new Map();

const getCached = (pincode) => {
  const entry = cache.get(pincode);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    cache.delete(pincode);
    return null;
  }
  return entry.value;
};

const setCached = (pincode, value) => {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    cache.delete(oldest);
  }
  cache.set(pincode, { value, expiresAt: Date.now() + CACHE_TTL_MS });
};

const fetchWithRetry = async (url, retries = 1) => {
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      return await axios.get(url, { timeout: REQUEST_TIMEOUT_MS });
    } catch (err) {
      lastErr = err;
      const status = err.response?.status;
      if (status && status < 500) break;
    }
  }
  throw lastErr;
};

/**
 * Looks up Indian postal location metadata from api.postalpincode.in.
 *
 * Returns explicit discriminated status:
 * - { status: "postal_found", city, state, country, postOfficesCount }
 * - { status: "not_found" }
 * - { status: "provider_unavailable", error }
 *
 * Note: Postal existence does NOT confirm shipping serviceability.
 */
const getPincodeDetails = async (pincode) => {
  const cached = getCached(pincode);
  if (cached) return { ...cached, cached: true };

  try {
    const res = await fetchWithRetry(
      `https://api.postalpincode.in/pincode/${encodeURIComponent(pincode)}`,
      1
    );

    const record = Array.isArray(res.data) ? res.data[0] : null;
    if (!record) {
      return { status: "provider_unavailable", error: "Unexpected postal response format" };
    }

    if (record.Status !== "Success" || !Array.isArray(record.PostOffice) || record.PostOffice.length === 0) {
      const notFound = { status: "not_found" };
      setCached(pincode, notFound);
      return notFound;
    }

    const postOffice = record.PostOffice[0];
    const result = {
      status: "postal_found",
      city: postOffice.District || "",
      state: postOffice.State || "",
      country: postOffice.Country || "India",
      area: postOffice.Name || "",
      postOfficesCount: record.PostOffice.length,
    };

    setCached(pincode, result);
    return result;
  } catch (error) {
    console.error("Pincode lookup error:", error.message);
    return { status: "provider_unavailable", error: error.message };
  }
};

module.exports = { getPincodeDetails };
