const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");
const authMiddleware = require("../middleware/authMiddleware");

// Stripe Hosted Checkout Session creation (Authentication Required)
// Note: /api/payment/webhook is mounted before express.json() in app.js
router.post("/create-checkout-session", authMiddleware, paymentController.createCheckoutSession);

module.exports = router;
