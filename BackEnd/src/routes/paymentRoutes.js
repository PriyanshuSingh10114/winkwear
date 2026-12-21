const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");
const authMiddleware = require("../middleware/authMiddleware");

router.get("/config", paymentController.getPaymentConfig);
router.post("/cashfree/create-order", authMiddleware, paymentController.createCashfreeOrder);
router.post("/cashfree/webhook", paymentController.handleCashfreeWebhook);

module.exports = router;
