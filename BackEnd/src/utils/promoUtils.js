/**
 * Server-Side Promo & Coupon Verification for Wink & Wear (INR)
 *
 * Guarantees that discount and total calculations cannot be tampered with by the client.
 * All amounts and thresholds are in Indian Rupees (INR / ₹).
 */

const FREE_SHIPPING_THRESHOLD = 999;
const STANDARD_SHIPPING_FEE = 79;

const PROMO_CODES = {
  SAVE15: { type: "percent", value: 15, min: 999 },
  SAVE25: { type: "percent", value: 25, min: 1999 },
  FLAT50: { type: "flat", value: 50, min: 499 },
  FREESHIP: { type: "shipping", value: STANDARD_SHIPPING_FEE },
  BLACKFRIDAY: { type: "percent", value: 50, fridayOnly: true },
};

const isFriday = () => new Date().getDay() === 5;

const calculateOrderTotals = (subtotal, rawCode = "") => {
  const safeSubtotal = Math.max(0, Number(subtotal) || 0);
  let discount = 0;
  let shipping =
    safeSubtotal === 0 || safeSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_FEE;
  const code = String(rawCode || "").trim().toUpperCase();
  let appliedCode = "";

  if (code && PROMO_CODES[code]) {
    const promo = PROMO_CODES[code];
    let isValid = true;

    if (promo.fridayOnly && !isFriday()) {
      isValid = false;
    }

    if (promo.min && safeSubtotal < promo.min) {
      isValid = false;
    }

    if (isValid) {
      appliedCode = code;
      if (promo.type === "percent") {
        discount = (safeSubtotal * promo.value) / 100;
      } else if (promo.type === "flat") {
        discount = promo.value;
      } else if (promo.type === "shipping") {
        shipping = 0;
      }
    }
  }

  discount = Math.min(Math.round(discount), safeSubtotal);
  const total = Math.max(0, Math.round(safeSubtotal - discount + shipping));

  return {
    subtotal: Math.round(safeSubtotal),
    discount,
    shipping,
    total,
    appliedCode,
  };
};

module.exports = {
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  PROMO_CODES,
  calculateOrderTotals,
};
