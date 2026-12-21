const Product = require("../models/Product");

const ALLOWED_FIELDS = [
  "name",
  "images",
  "image",
  "gallery",
  "category",
  "gender",
  "type",
  "season",
  "style",
  "occasion",
  "description",
  "new_price",
  "old_price",
  "stock",
  "sizes",
  "colors",
  "brand",
  "sku",
  "slug",
  "available",
];

const addProduct = async (productData = {}) => {
  if (!productData.name || typeof productData.name !== "string") {
    const err = new Error("Product name is required.");
    err.status = 400;
    throw err;
  }

  const newPrice = Number(productData.new_price);
  if (!Number.isFinite(newPrice) || newPrice <= 0) {
    const err = new Error("Valid positive product price is required.");
    err.status = 400;
    throw err;
  }

  if (productData.stock !== undefined) {
    const stock = Number(productData.stock);
    if (!Number.isInteger(stock) || stock < 0) {
      const err = new Error("Valid non-negative stock quantity is required.");
      err.status = 400;
      throw err;
    }
  }

  const lastProduct = await Product.findOne({})
    .sort({ id: -1 })
    .select("id")
    .lean();

  const id = lastProduct && typeof lastProduct.id === "number" ? lastProduct.id + 1 : 1;

  const safeData = {};
  ALLOWED_FIELDS.forEach((field) => {
    if (productData[field] !== undefined) {
      safeData[field] = productData[field];
    }
  });
  safeData.name = productData.name.trim();
  safeData.new_price = newPrice;
  if (productData.stock !== undefined) {
    safeData.stock = Number(productData.stock);
  }
  if (productData.old_price !== undefined && productData.old_price !== "") {
    const oldPrice = Number(productData.old_price);
    if (Number.isFinite(oldPrice) && oldPrice >= 0) {
      safeData.old_price = oldPrice;
    }
  }

  const product = new Product({ id, ...safeData });
  await product.save();
  return product;
};

const removeProduct = async (id) => {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) {
    const err = new Error("Valid product id is required.");
    err.status = 400;
    throw err;
  }
  return await Product.findOneAndDelete({ id: numId });
};

const getAllProducts = async (filters = {}) => {
  const query = {};

  // Coerce query parameters to primitives to prevent NoSQL operator injection
  if (typeof filters.category === "string" && filters.category.trim()) {
    query.category = filters.category.trim();
  }
  if (filters.available !== undefined) {
    if (filters.available === "true" || filters.available === true) {
      query.available = true;
    } else if (filters.available === "false" || filters.available === false) {
      query.available = false;
    }
  }

  let dbQuery = Product.find(query).lean();

  if (filters.limit) {
    const limit = Math.min(Math.max(Number(filters.limit) || 20, 1), 1000);
    const page = Math.max(Number(filters.page) || 1, 1);
    const skip = (page - 1) * limit;
    dbQuery = dbQuery.skip(skip).limit(limit);
  }

  return await dbQuery;
};

const getNewCollection = async () => {
  return await Product.find({ available: { $ne: false } })
    .sort({ date: -1, id: -1 })
    .limit(8)
    .lean();
};

const getPopularInWomen = async () => {
  return await Product.find({ category: "women", available: { $ne: false } })
    .sort({ date: -1, id: -1 })
    .limit(4)
    .lean();
};

module.exports = {
  addProduct,
  removeProduct,
  getAllProducts,
  getNewCollection,
  getPopularInWomen,
};
