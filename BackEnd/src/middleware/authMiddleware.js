const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const env = require("../config/env");
const User = require("../models/User");

const extractToken = (req) => {
  const headerToken = req.header("auth-token");
  if (headerToken) return headerToken;

  const authHeader = req.header("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
};

const authMiddleware = async (req, res, next) => {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      code: "AUTH_REQUIRED",
      message: "Please log in to continue.",
      errors: "Authentication required",
    });
  }

  try {
    const data = jwt.verify(token, env.JWT_SECRET);
    if (!data?.user?.id) {
      return res.status(401).json({
        success: false,
        code: "TOKEN_INVALID",
        message: "Your session is invalid. Please log in again.",
        errors: "Invalid token payload",
      });
    }
    req.user = data.user;
    next();
  } catch (err) {
    const isExpired = err?.name === "TokenExpiredError";
    return res.status(401).json({
      success: false,
      code: isExpired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
      message: isExpired
        ? "Your session has expired. Please log in again."
        : "Your session is invalid or has reset. Please log in again.",
      errors: "Invalid or expired token",
    });
  }
};

const safeKeyMatch = (provided, expected) => {
  if (!provided || !expected) return false;
  const a = Buffer.from(String(provided));
  const b = Buffer.from(String(expected));
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

const requireAdmin = async (req, res, next) => {
  try {
    // Allow dedicated server-side Admin API key when configured
    const apiKey = req.header("x-admin-api-key");
    if (env.ADMIN_API_KEY && safeKeyMatch(apiKey, env.ADMIN_API_KEY)) {
      req.isAdmin = true;
      return next();
    }

    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ success: false, message: "Admin authentication required" });
    }

    let data;
    try {
      data = jwt.verify(token, env.JWT_SECRET);
    } catch {
      return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }

    const user = await User.findById(data?.user?.id).select("role").lean();
    if (!user || user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Admin access required" });
    }

    req.user = { id: user._id, role: user.role };
    req.isAdmin = true;
    next();
  } catch (err) {
    next(err);
  }
};

authMiddleware.requireAdmin = requireAdmin;
module.exports = authMiddleware;
