const User = require("../models/User");

const MAX_QTY_PER_PRODUCT = 10;

const normalizeItemId = (itemId) => {
  const str = String(itemId ?? "").trim();
  if (!/^\d+$/.test(str)) {
    const err = new Error("Invalid item ID");
    err.status = 400;
    throw err;
  }
  return str;
};

const addToCart = async (userId, itemId) => {
  const safeId = normalizeItemId(itemId);
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  if (!user.cartData || typeof user.cartData !== "object") {
    user.cartData = {};
  }

  const currentQty = Number(user.cartData[safeId]) || 0;
  user.cartData[safeId] = Math.min(currentQty + 1, MAX_QTY_PER_PRODUCT);
  user.markModified("cartData");
  await user.save();
  return "Added";
};

const removeFromCart = async (userId, itemId) => {
  const safeId = normalizeItemId(itemId);
  const user = await User.findById(userId);
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }

  if (!user.cartData || typeof user.cartData !== "object") {
    user.cartData = {};
  }

  const currentQty = Number(user.cartData[safeId]) || 0;
  user.cartData[safeId] = Math.max(currentQty - 1, 0);
  user.markModified("cartData");
  await user.save();
  return "Removed";
};

const getCart = async (userId) => {
  const user = await User.findById(userId).select("cartData").lean();
  if (!user) {
    const err = new Error("User not found");
    err.status = 404;
    throw err;
  }
  return user.cartData || {};
};

module.exports = {
  addToCart,
  removeFromCart,
  getCart,
};
