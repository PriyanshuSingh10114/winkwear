const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const emailSender = require("../utils/emailSender");
const { escapeHtml } = require("../utils/escapeHtml");
const { calculateOrderTotals } = require("../utils/promoUtils");
const env = require("../config/env");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PIN_REGEX = /^[1-9]\d{5}$/;

const createHttpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const placeOrder = async (userId, orderData = {}) => {
  const { email, name, order, address, items, couponCode } = orderData;

  if (
    !email ||
    !EMAIL_REGEX.test(String(email).trim()) ||
    !name ||
    !String(name).trim() ||
    !order ||
    !address ||
    !Array.isArray(items) ||
    !items.length
  ) {
    throw createHttpError(400, "Invalid order payload");
  }

  const cleanStreet = String(address.street || "").trim();
  const cleanPhone = String(address.phone || "").replace(/\D/g, "");
  const cleanPincode = String(address.pincode || address.zipCode || "").trim();

  if (!cleanStreet || cleanPhone.length < 10) {
    throw createHttpError(400, "Invalid shipping address or phone number");
  }
  if (!INDIAN_PIN_REGEX.test(cleanPincode)) {
    throw createHttpError(400, "Invalid 6-digit Indian PIN code");
  }

  const requestedMethod = String(order.paymentMethod || "COD").toUpperCase().trim();
  if (requestedMethod !== "COD") {
    throw createHttpError(
      400,
      "Selected payment method is not currently available for direct order placement."
    );
  }

  // Fetch authoritative prices & stock from MongoDB when products exist in DB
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
    if (dbProduct) {
      if (dbProduct.available === false) {
        throw createHttpError(400, `Product "${dbProduct.name}" is currently unavailable.`);
      }
      if (typeof dbProduct.stock === "number" && dbProduct.stock < quantity) {
        throw createHttpError(
          400,
          dbProduct.stock <= 0
            ? `Product "${dbProduct.name}" is out of stock.`
            : `Only ${dbProduct.stock} unit(s) available for "${dbProduct.name}".`
        );
      }
    }

    const unitPrice = dbProduct ? Number(dbProduct.new_price) : Number(item.price);
    const itemName = dbProduct ? String(dbProduct.name) : String(item.name || "").trim();
    const itemImage = dbProduct ? String(dbProduct.images || dbProduct.image || "") : String(item.image || "");

    if (!itemName || !Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw createHttpError(400, `Invalid price or item data for product #${productId}`);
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
    throw createHttpError(400, "Invalid cart items");
  }

  // Recompute totals authoritatively server-side
  const totals = calculateOrderTotals(subtotal, couponCode || order.promoCode || "");
  if (totals.total <= 0) {
    throw createHttpError(400, "Invalid order total");
  }

  const allowedPaymentMethod = "COD";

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

  // Atomically reserve inventory for products managed in MongoDB (rollback on failure)
  const reservedItems = [];
  try {
    for (const item of detailedItems) {
      if (!dbProductMap.has(item.productId)) continue;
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
        throw createHttpError(409, `Insufficient stock for product #${item.productId}`);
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
        street: cleanStreet.slice(0, 200),
        city: String(address.city || "").trim().slice(0, 100),
        state: String(address.state || "").trim().slice(0, 100),
        pincode: cleanPincode,
        country: String(address.country || "India").trim().slice(0, 80),
      },
      subtotal: totals.subtotal,
      discount: totals.discount,
      shipping: totals.shipping,
      total: totals.total,
      currency: "INR",
      promoCode: totals.appliedCode,
      paymentMethod: allowedPaymentMethod,
      paymentProvider: "cod",
      paymentStatus: "pending",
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
        `<tr><td>${escapeHtml(item.name)}</td><td align="center">${item.quantity}</td><td align="right">₹${Math.round(item.price)}</td></tr>`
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
            <p><strong>Subtotal:</strong> ₹${Math.round(newOrder.subtotal)}</p>
            ${newOrder.discount > 0 ? `<p><strong>Discount:</strong> -₹${Math.round(newOrder.discount)}</p>` : ""}
            <p><strong>Shipping:</strong> ₹${Math.round(newOrder.shipping)}</p>
            <p style="font-size:18px;">
              <strong>Total:</strong> ₹${Math.round(newOrder.total)}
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

const getAllOrdersAdmin = async () => {
  return await Order.find({})
    .sort({ createdAt: -1 })
    .populate("userId", "name email")
    .lean();
};

const updateOrderStatusAdmin = async (orderId, nextStatus) => {
  const allowed = ["Pending Payment", "Placed", "Processing", "Shipped", "Delivered", "Cancelled"];
  if (!mongoose.Types.ObjectId.isValid(orderId) || !allowed.includes(nextStatus)) {
    throw createHttpError(400, "Invalid order ID or status.");
  }
  const order = await Order.findById(orderId);
  if (!order) return null;

  order.status = nextStatus;
  order.tracking.push({ step: `Status updated to ${nextStatus}`, date: new Date() });
  await order.save();
  return order;
};

module.exports = {
  placeOrder,
  getMyOrders,
  getOrderById,
  cancelOrder,
  getPaymentStatus,
  getAllOrdersAdmin,
  updateOrderStatusAdmin,
};
