const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const emailSender = require("../utils/emailSender");
const { escapeHtml } = require("../utils/escapeHtml");
const { calculateOrderTotals } = require("../utils/promoUtils");
const env = require("../config/env");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const placeOrder = async (userId, orderData = {}) => {
  const { email, name, order, address, items, couponCode } = orderData;

  if (
    !email ||
    !EMAIL_REGEX.test(String(email).trim()) ||
    !name ||
    !order ||
    !address ||
    !Array.isArray(items) ||
    !items.length
  ) {
    throw new Error("Invalid order payload");
  }

  // Fetch authoritative prices from MongoDB when products exist in DB
  const productIds = items.map((i) => Number(i.productId)).filter(Boolean);
  const dbProducts = await Product.find({ id: { $in: productIds } }).lean();
  const dbProductMap = new Map(dbProducts.map((p) => [p.id, p]));

  const detailedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const productId = Number(item.productId);
    const quantity = Math.min(Math.max(Math.floor(Number(item.quantity) || 0), 0), 10);
    if (!productId || quantity <= 0) continue;

    const dbProduct = dbProductMap.get(productId);
    const unitPrice = dbProduct ? Number(dbProduct.new_price) : Number(item.price);
    const itemName = dbProduct ? String(dbProduct.name) : String(item.name || "").trim();
    const itemImage = dbProduct ? String(dbProduct.images || dbProduct.image || "") : String(item.image || "");

    if (!itemName || !Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new Error(`Invalid price or item data for product #${productId}`);
    }

    subtotal += unitPrice * quantity;
    detailedItems.push({
      productId,
      name: itemName,
      price: unitPrice,
      quantity,
      image: itemImage,
    });
  }

  if (!detailedItems.length) {
    throw new Error("Invalid cart items");
  }

  // Recompute totals authoritatively server-side
  const totals = calculateOrderTotals(subtotal, couponCode || order.promoCode || "");
  const allowedPaymentMethod = order.paymentMethod === "COD" ? "COD" : "COD";

  // Duplicate order guard: block accidental double-submit within 15 seconds
  const recentCutoff = new Date(Date.now() - 15 * 1000);
  const duplicate = await Order.findOne({
    userId,
    paymentMethod: allowedPaymentMethod,
    total: totals.total,
    status: "Placed",
    createdAt: { $gte: recentCutoff },
  })
    .select("_id")
    .lean();

  if (duplicate) {
    return duplicate._id;
  }

  const reservedItems = [];
  try {
    for (const item of detailedItems) {
      const reserved = await Product.findOneAndUpdate(
        {
          id: item.productId,
          available: { $ne: false },
          stock: { $gte: item.quantity },
        },
        { $inc: { stock: -item.quantity } },
        { new: true }
      ).lean();

      if (!reserved) {
        const err = new Error(`Insufficient stock for product #${item.productId}`);
        err.status = 409;
        throw err;
      }
      reservedItems.push(item);
    }
  } catch (error) {
    for (const item of reservedItems) {
      await Product.updateOne(
        { id: item.productId },
        { $inc: { stock: item.quantity } }
      );
    }
    throw error;
  }

  let newOrder;
  try {
    newOrder = new Order({
      userId,
      items: detailedItems,
      address: {
        name: String(name).trim().slice(0, 100),
        phone: String(address.phone || "").trim().slice(0, 20),
        street: String(address.street || "").trim().slice(0, 200),
        city: String(address.city || "").trim().slice(0, 100),
        state: String(address.state || "").trim().slice(0, 100),
        pincode: String(address.pincode || address.zipCode || "").trim().slice(0, 20),
        country: String(address.country || "India").trim().slice(0, 80),
      },
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      total: totals.total,
      promoCode: totals.appliedCode,
      paymentMethod: allowedPaymentMethod,
      status: "Placed",
      tracking: [{ step: "Order Placed", date: new Date() }],
    });

    await newOrder.save();
  } catch (error) {
    for (const item of reservedItems) {
      await Product.updateOne(
        { id: item.productId },
        { $inc: { stock: item.quantity } }
      );
    }
    throw error;
  }

  const itemsHtml = detailedItems
    .map(
      (item) =>
        `<tr><td>${escapeHtml(item.name)}</td><td align="center">${item.quantity}</td><td align="right">${escapeHtml(item.price.toFixed(2))}</td></tr>`
    )
    .join("");

  const fromAddress = env.EMAIL_USER ? `"Wink & Wear" <${env.EMAIL_USER}>` : undefined;

  emailSender
    .sendEmail({
      from: fromAddress,
      to: String(email).trim(),
      subject: `Order Confirmation • ${newOrder._id}`,
      html: `
        <div style="font-family:Arial,Helvetica,sans-serif; background:#f6f6f6; padding:30px;">
          <div style="max-width:600px; margin:auto; background:#ffffff; padding:24px; border-radius:8px;">
            <h2 style="margin-bottom:8px;">Hi ${escapeHtml(newOrder.address.name)},</h2>
            <p>Thank you for shopping with <strong>Wink &amp; Wear</strong> 🎉</p>
            <hr style="margin:20px 0;" />
            <p><strong>Order ID:</strong> ${escapeHtml(newOrder._id)}</p>
            <p><strong>Order Date:</strong> ${escapeHtml(new Date(newOrder.createdAt).toDateString())}</p>
            <p><strong>Payment Method:</strong> ${escapeHtml(newOrder.paymentMethod)}</p>
            <h3 style="margin-top:24px;">Items Ordered</h3>
            <table width="100%" style="border-collapse:collapse;">
              <thead>
                <tr style="border-bottom:1px solid #ddd;">
                  <th align="left">Product</th>
                  <th align="center">Qty</th>
                  <th align="right">Price</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
            <hr style="margin:20px 0;" />
            <p><strong>Subtotal:</strong> ${escapeHtml(newOrder.subtotal.toFixed(2))}</p>
            ${newOrder.discount > 0 ? `<p><strong>Discount:</strong> -${escapeHtml(newOrder.discount.toFixed(2))}</p>` : ""}
            <p><strong>Shipping:</strong> ${escapeHtml(newOrder.shipping.toFixed(2))}</p>
            <p style="font-size:18px;">
              <strong>Total:</strong> ${escapeHtml(newOrder.total.toFixed(2))}
            </p>
            <h3 style="margin-top:24px;">Delivery Address</h3>
            <p>
              ${escapeHtml(newOrder.address.name)}<br/>
              ${escapeHtml(newOrder.address.street)}<br/>
              ${escapeHtml(newOrder.address.city)}, ${escapeHtml(newOrder.address.state)} – ${escapeHtml(newOrder.address.pincode)}<br/>
              ${escapeHtml(newOrder.address.country)}<br/>
              📞 ${escapeHtml(newOrder.address.phone)}
            </p>
            <hr style="margin:20px 0;" />
            <p>📦 Your order will be delivered within <strong>5–7 business days</strong>.</p>
            <p style="margin-top:30px;">
              — Team <strong>Wink &amp; Wear</strong><br/>
              <small>Need help? Contact support@winkandwear.com</small>
            </p>
          </div>
        </div>
      `,
    })
    .catch((err) => {
      console.error("Async Order Email Error:", err.message);
    });

  return newOrder._id;
};

const getMyOrders = async (userId) => {
  return await Order.find({ userId }).sort({ createdAt: -1 }).lean();
};

const getOrderById = async (userId, orderId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return null;
  }
  return await Order.findOne({ _id: orderId, userId }).lean();
};

const cancelOrder = async (userId, orderId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return false;
  }
  const order = await Order.findOne({ _id: orderId, userId });

  if (!order || !["Placed", "Processing"].includes(order.status)) {
    return false;
  }

  order.status = "Cancelled";
  order.tracking.push({
    step: "Order Cancelled",
    date: new Date(),
  });

  await order.save();
  await Promise.all(
    order.items.map((item) =>
      Product.updateOne(
        { id: item.productId },
        { $inc: { stock: item.quantity } }
      )
    )
  );
  return true;
};

const getPaymentStatus = async (userId, orderId) => {
  if (!mongoose.Types.ObjectId.isValid(orderId)) {
    return null;
  }
  return await Order.findOne({ _id: orderId, userId })
    .select(
      "paymentStatus status total subtotal discount shipping items createdAt address tracking stripeSessionId paymentMethod"
    )
    .lean();
};

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getPaymentStatus,
};
