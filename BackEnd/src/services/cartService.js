const User = require("../models/User");
const Product = require("../models/Product");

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
  const product = await Product.findOne({ id: Number(safeId) }).select("stock available").lean();
  if (!product || product.available === false) {
    const err = new Error("Product is unavailable");
    err.status = 404;
    throw err;
  }
  const stock = Number(product.stock);
  if (Number.isFinite(stock) && stock <= 0) {
    const err = new Error("Product is out of stock");
    err.status = 409;
    throw err;
  }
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
  const stockLimit = Number.isFinite(stock) ? Math.max(0, stock) : MAX_QTY_PER_PRODUCT;
  user.cartData[safeId] = Math.min(currentQty + 1, stockLimit, MAX_QTY_PER_PRODUCT);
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
