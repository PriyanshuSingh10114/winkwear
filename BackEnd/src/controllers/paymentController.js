const Order = require("../models/Order");
const {
  getPaymentCapabilities,
  isCashfreeConfigured,
  verifyWebhookSignature,
} = require("../services/cashfreeService");

const getPaymentConfig = (req, res) => {
  res.json(getPaymentCapabilities());
};

const createCashfreeOrder = async (req, res) => {
  if (!isCashfreeConfigured()) {
    return res.status(503).json({
      success: false,
      code: "GATEWAY_NOT_CONFIGURED",
      message: "Online payments are coming soon. Please use Cash on Delivery.",
    });
  }
  return res.status(501).json({
    success: false,
    code: "SANDBOX_VERIFICATION_REQUIRED",
    message:
      "Cashfree merchant credentials must be verified in sandbox before enabling live online checkout.",
  });
};

const handleCashfreeWebhook = async (req, res) => {
  try {
    if (!isCashfreeConfigured()) {
      return res.status(503).json({
        success: false,
        message: "Cashfree webhook is not configured.",
      });
    }

    const signature = req.header("x-webhook-signature");
    const timestamp = req.header("x-webhook-timestamp");
    const idempotencyKey = req.header("x-idempotency-key") || "";

    const verification = verifyWebhookSignature({
      signature,
      timestamp,
      rawBody: req.rawBody,
    });

    if (!verification.valid) {
      return res.status(400).json({
        success: false,
        message: verification.reason || "Invalid webhook signature",
      });
    }

    const event = JSON.parse(req.rawBody);
    const cfOrderId = event?.data?.order?.order_id;
    const paidAmount = Number(event?.data?.payment?.payment_amount);
    const paidCurrency = String(event?.data?.payment?.payment_currency || "").toUpperCase();
    const paymentStatus = String(event?.data?.payment?.payment_status || "").toUpperCase();
    const cfPaymentId = event?.data?.payment?.cf_payment_id
      ? String(event.data.payment.cf_payment_id)
      : "";

    if (!cfOrderId) {
      return res.status(200).json({ success: true, ignored: true });
    }

    const order = await Order.findOne({ cashfreeOrderId: cfOrderId });
    if (!order) {
      return res.status(200).json({ success: true, ignored: true });
    }

    // Idempotent duplicate delivery check
    if (idempotencyKey && order.webhookIdempotencyKeys.includes(idempotencyKey)) {
      return res.status(200).json({ success: true, duplicate: true });
    }

    if (paymentStatus === "SUCCESS") {
      // Strictly validate payable amount and currency before marking paid
      if (
        paidCurrency !== "INR" ||
        !Number.isFinite(paidAmount) ||
        Math.round(paidAmount) !== Math.round(Number(order.total))
      ) {
        return res.status(400).json({
          success: false,
          message: "Payment amount or currency mismatch.",
        });
      }

      order.paymentStatus = "paid";
      order.status = order.status === "Pending Payment" ? "Placed" : order.status;
      if (cfPaymentId) order.cfPaymentId = cfPaymentId;
      order.tracking.push({ step: "Online Payment Verified", date: new Date() });
    } else if (["FAILED", "CANCELLED", "USER_DROPPED"].includes(paymentStatus)) {
      if (order.paymentStatus !== "paid") {
        order.paymentStatus = "failed";
      }
    }

    if (idempotencyKey) {
      order.webhookIdempotencyKeys.push(idempotencyKey);
    }

    await order.save();
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error("Cashfree webhook error:", err.message);
    return res.status(400).json({ success: false, message: "Invalid webhook payload" });
  }
};

module.exports = {
  getPaymentConfig,
  createCashfreeOrder,
  handleCashfreeWebhook,
};
