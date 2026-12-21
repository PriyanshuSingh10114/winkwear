/**
 * Centralized INR Price Formatting Utility for Wink & Wear.
 *
 * Source of Truth: Product prices are stored directly in Indian Rupees (INR / ₹).
 * (Previously multiplied every price by 85, causing ₹799 seed products to display as ₹67,915.)
 */

/**
 * Normalizes a numeric price value in INR without currency multiplication.
 * @param {number|string} amount - Price in INR
 * @returns {number} Safe non-negative INR number
 */
export const toInrAmount = (amount) => {
  const num = Number(amount);
  if (!Number.isFinite(num) || num < 0) return 0;
  return Math.round(num);
};

// Backwards-compatible alias kept so existing imports keep working safely
export const convertUsdToInr = toInrAmount;
export const USD_TO_INR_RATE = 1;

/**
 * Formats a numeric price directly as Indian Rupees (e.g. ₹799, ₹1,499).
 * @param {number|string} amount - Price value in INR
 * @returns {string} Formatted INR price string
 */
export const formatPrice = (amount) => {
  const inrValue = toInrAmount(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(inrValue);
};

export default formatPrice;
