const Review = require("../models/Review");
const User = require("../models/User");

const addReview = async (userId, productId, rating, comment) => {
  const numProductId = Number(productId);
  const numRating = Number(rating);
  const cleanComment = String(comment || "").trim();

  if (!Number.isInteger(numProductId) || numProductId <= 0) {
    return false;
  }
  if (!Number.isFinite(numRating) || numRating < 1 || numRating > 5) {
    return false;
  }
  if (!cleanComment || cleanComment.length > 2000) {
    return false;
  }

  const existing = await Review.findOne({
    productId: numProductId,
    userId,
  }).lean();

  if (existing) {
    return false;
  }

  const user = await User.findById(userId).select("name").lean();
  if (!user) {
    return false;
  }

  const review = new Review({
    productId: numProductId,
    rating: Math.round(numRating),
    comment: cleanComment,
    userId,
    userName: user.name || "Customer",
  });

  await review.save();
  return true;
};

const getReviewsByProduct = async (productId) => {
  const numProductId = Number(productId);
  if (!Number.isFinite(numProductId)) return [];
  return await Review.find({ productId: numProductId })
    .sort({ date: -1 })
    .select("productId userName rating comment date")
    .lean();
};

const getRatingByProduct = async (productId) => {
  const numProductId = Number(productId);
  if (!Number.isFinite(numProductId)) return { avgRating: 0, count: 0 };
  const result = await Review.aggregate([
    { $match: { productId: numProductId } },
    {
      $group: {
        _id: "$productId",
        avgRating: { $avg: "$rating" },
        count: { $sum: 1 },
      },
    },
  ]);

  return result[0] || { avgRating: 0, count: 0 };
};

module.exports = {
  addReview,
  getReviewsByProduct,
  getRatingByProduct,
};
