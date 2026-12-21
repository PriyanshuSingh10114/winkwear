const express = require("express");
const cors = require("cors");
const compression = require("compression");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const env = require("./config/env");

// Middlewares
const errorHandler = require("./middleware/errorHandler");

// Routes
const productRoutes = require("./routes/productRoutes");
const userRoutes = require("./routes/userRoutes");
const cartRoutes = require("./routes/cartRoutes");
const reviewRoutes = require("./routes/reviewRoutes");
const orderRoutes = require("./routes/orderRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const newsletterRoutes = require("./routes/newsletterRoutes");
const pincodeRoutes = require("./routes/pincodeRoutes");
const chatbotRoutes = require("./routes/chatbotRoutes");
const businessEnquiryRoutes = require("./routes/businessEnquiryRoutes");
const paymentController = require("./controllers/paymentController");
const seoController = require("./controllers/seoController");

const app = express();

/* ================= HARDENING & PROXY ================= */
app.disable("x-powered-by");
if (env.IS_PRODUCTION || env.TRUST_PROXY === "1" || env.TRUST_PROXY === "true") {
  app.set("trust proxy", 1);
}

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

/* ================= COMPRESSION & TIMING ================= */
app.use(compression());

// Safe request latency logging (never logs sensitive payloads or tokens)
app.use((req, res, next) => {
  const start = process.hrtime.bigint();
  res.on("finish", () => {
    const end = process.hrtime.bigint();
    const duration = Number(end - start) / 1_000_000;
    if (!req.originalUrl.startsWith("/uploads")) {
      const safePath = req.originalUrl.split("?")[0];
      console.log(
        `[PERF] ${req.method} ${safePath} -> ${res.statusCode} (${duration.toFixed(1)}ms)`
      );
    }
  });
  next();
});

/* ================= CORS ================= */
const allowedOrigins = new Set(
  [
    env.VITE_API_FRONTEND_URL,
    env.CLIENT_URL,
    env.ADMIN_URL,
    "https://winkandwear.com",
    "https://www.winkandwear.com",
    ...(env.IS_PRODUCTION
      ? []
      : ["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:3000"]),
  ].filter(Boolean)
);

app.use(
  cors({
    origin: function (origin, callback) {
      // Allow non-browser / same-origin requests without Origin header
      if (!origin || allowedOrigins.has(origin)) {
        return callback(null, true);
      }
      const err = new Error("Not allowed by CORS");
      err.status = 403;
      return callback(err, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "auth-token", "x-admin-api-key"],
  })
);

/* ================= RATE LIMITERS ================= */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many requests, please try again later." },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Try again later." },
});

const chatbotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Rate limit reached for Winkie. Please wait a moment." },
});

const newsletterLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many subscription requests. Try again later." },
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many checkout requests. Try again later." },
});

const businessEnquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "Too many enquiry submissions. Please try again later." },
});

/* ================= STRIPE RAW WEBHOOK ================= */
// Must precede express.json() for cryptographic signature validation
app.post(
  "/api/payment/webhook",
  express.raw({ type: "application/json" }),
  paymentController.handleWebhook
);

/* ================= BODY PARSER ================= */
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

/* ================= STATIC FILES ================= */
app.use(
  "/uploads",
  express.static("uploads/images", {
    maxAge: "7d",
    etag: true,
    lastModified: true,
    dotfiles: "ignore",
    index: false,
    setHeaders: (res) => {
      res.setHeader("X-Content-Type-Options", "nosniff");
    },
  })
);

/* ================= APPLY RATE LIMITING ================= */
app.use("/login", authLimiter);
app.use("/signup", authLimiter);
app.use("/auth/google", authLimiter);
app.use("/subscribe", newsletterLimiter);
app.use("/api/chatbot", chatbotLimiter);
app.use("/api/business-enquiries", businessEnquiryLimiter);
app.use("/api/payment/create-checkout-session", paymentLimiter);
app.use(apiLimiter);

/* ================= ROUTES ================= */
app.use("/", productRoutes);
app.use("/", userRoutes);
app.use("/", cartRoutes);
app.use("/", reviewRoutes);
app.use("/", newsletterRoutes);

app.use("/api/orders", orderRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/pincode", pincodeRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/business-enquiries", businessEnquiryRoutes);

/* ================= BASIC & SEO ROUTES ================= */
app.get("/sitemap.xml", seoController.getSitemap);
app.get("/robots.txt", seoController.getRobots);
app.get("/", (_, res) => res.send("Express App is Running"));
app.get("/health", (_, res) =>
  res.json({ success: true, message: "Backend is running" })
);

/* ================= 404 HANDLER ================= */
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

/* ================= ERROR HANDLER ================= */
app.use(errorHandler);

module.exports = app;
