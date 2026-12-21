const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Users",
      required: true,
    },

    items: [
      {
        productId: Number,
        name: String,
        price: Number,
        quantity: Number,
        image: String,
      },
    ],

    address: {
      name: String,
      phone: String,
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: "India" },
    },

    paymentMethod: {
      type: String,
      enum: ["COD", "CASHFREE", "CASHFREE_UPI_QR"],
      default: "COD",
    },

    paymentProvider: {
      type: String,
      default: "cod",
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
    },

    cashfreeOrderId: {
      type: String,
      sparse: true,
      index: true,
    },

    paymentSessionId: {
      type: String,
      sparse: true,
    },

    cfPaymentId: {
      type: String,
      sparse: true,
    },

    webhookIdempotencyKeys: {
      type: [String],
      default: [],
    },

    stripeSessionId: {
      type: String,
      sparse: true,
      index: true,
    },

    stripePaymentIntentId: {
      type: String,
      sparse: true,
    },

    subtotal: Number,
    shipping: Number,
    discount: {
      type: Number,
      default: 0,
    },
    promoCode: {
      type: String,
      default: "",
    },
    total: Number,
    currency: {
      type: String,
      default: "INR",
    },

    status: {
      type: String,
      enum: ["Pending Payment", "Placed", "Processing", "Shipped", "Delivered", "Cancelled"],
      default: "Placed",
    },

    tracking: [
      {
        step: String,
        date: Date,
      },
    ],
  },
  { timestamps: true }
);

// Compound index for querying user orders in chronological order
orderSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Order", orderSchema);

