const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const env = require("../config/env");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_GENDERS = new Set(["", "male", "female", "other"]);

const googleClient = env.GOOGLE_CLIENT_ID
  ? new OAuth2Client(env.GOOGLE_CLIENT_ID)
  : null;

const createHttpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const generateToken = (user) => {
  return jwt.sign({ user: { id: user._id } }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN || "7d",
  });
};

const isBcryptHash = (str) => {
  return typeof str === "string" && /^\$2[aby]\$\d{2}\$/.test(str);
};

const signup = async (userData = {}) => {
  const rawEmail = typeof userData.email === "string" ? userData.email : "";
  const rawName = typeof userData.name === "string" ? userData.name : "";
  const rawPassword = typeof userData.password === "string" ? userData.password : "";

  const normalizedEmail = rawEmail.toLowerCase().trim();
  const cleanName = rawName.trim();

  if (!cleanName || cleanName.length > 100) {
    throw createHttpError(400, "Please provide a valid name (1–100 characters).");
  }
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    throw createHttpError(400, "Please provide a valid email address.");
  }
  if (rawPassword.length < 8 || rawPassword.length > 128) {
    throw createHttpError(400, "Password must be between 8 and 128 characters.");
  }

  const check = await User.findOne({ email: normalizedEmail }).lean();
  if (check) {
    return null;
  }

  const hashedPassword = await bcrypt.hash(rawPassword, 10);

  const cart = {};
  for (let i = 0; i < 300; i++) cart[i] = 0;

  // Explicit field allowlist prevents mass-assignment (e.g. role escalation)
  const user = new User({
    name: cleanName,
    email: normalizedEmail,
    password: hashedPassword,
    role: "user",
    cartData: cart,
  });
  await user.save();

  return {
    token: generateToken(user),
    name: user.name,
    email: user.email,
  };
};

const login = async (email, password) => {
  if (typeof email !== "string" || typeof password !== "string") {
    return null;
  }
  const normalizedEmail = email.toLowerCase().trim();
  if (!EMAIL_REGEX.test(normalizedEmail) || !password) {
    return null;
  }

  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !user.password) {
    return null;
  }

  let isPasswordValid = false;

  if (isBcryptHash(user.password)) {
    isPasswordValid = await bcrypt.compare(password, user.password);
  } else if (user.password === password) {
    // Legacy plaintext password check with on-the-fly migration to bcrypt
    isPasswordValid = true;
    user.password = await bcrypt.hash(password, 10);
  }

  if (!isPasswordValid) {
    return null;
  }

  user.lastLogin = new Date();
  await user.save();

  return {
    token: generateToken(user),
    name: user.name,
    email: user.email,
  };
};

const googleAuth = async (credential) => {
  if (!googleClient || !env.GOOGLE_CLIENT_ID) {
    throw createHttpError(503, "Google authentication is not configured on the server.");
  }
  if (typeof credential !== "string" || !credential.trim()) {
    throw createHttpError(400, "Missing Google credential.");
  }

  const ticket = await googleClient.verifyIdToken({
    idToken: credential,
    audience: env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  const normalizedEmail = String(payload?.email || "").toLowerCase().trim();
  if (!normalizedEmail || !payload?.email_verified) {
    throw createHttpError(401, "Google account email is not verified.");
  }

  let user = await User.findOne({ email: normalizedEmail });

  if (!user) {
    const cart = {};
    for (let i = 0; i < 300; i++) cart[i] = 0;

    const randomPassword = crypto.randomBytes(32).toString("hex");
    const dummyHashedPassword = await bcrypt.hash(randomPassword, 10);

    user = new User({
      name: String(payload.name || "Member").trim().slice(0, 100),
      email: normalizedEmail,
      password: dummyHashedPassword,
      role: "user",
      cartData: cart,
    });
  }

  user.lastLogin = new Date();
  await user.save();

  return {
    token: generateToken(user),
    name: user.name,
    email: user.email,
  };
};

const getUserProfile = async (userId) => {
  return await User.findById(userId).select("-password").lean();
};

const updateUserProfile = async (userId, profileData = {}) => {
  const updates = {};

  if (profileData.phone !== undefined) {
    const phone = String(profileData.phone).trim();
    if (phone.length > 20) {
      throw createHttpError(400, "Invalid phone number length.");
    }
    updates.phone = phone;
  }

  if (profileData.gender !== undefined) {
    const gender = String(profileData.gender).toLowerCase().trim();
    if (!ALLOWED_GENDERS.has(gender)) {
      throw createHttpError(400, "Invalid gender selection.");
    }
    updates.gender = gender;
  }

  if (profileData.dob !== undefined && profileData.dob !== "") {
    const parsedDob = new Date(profileData.dob);
    if (Number.isNaN(parsedDob.getTime())) {
      throw createHttpError(400, "Invalid date of birth.");
    }
    updates.dob = parsedDob;
  }

  return await User.findByIdAndUpdate(userId, updates, { new: true })
    .select("-password")
    .lean();
};

const updateUserAvatar = async (userId, filename) => {
  const baseUrl = env.VITE_API_BACKEND_URL
    ? env.VITE_API_BACKEND_URL.replace(/\/+$/, "")
    : "";
  const avatarUrl = `${baseUrl}/uploads/${filename}`;
  await User.findByIdAndUpdate(userId, { avatar: avatarUrl });
  return avatarUrl;
};

module.exports = {
  signup,
  login,
  googleAuth,
  getUserProfile,
  updateUserProfile,
  updateUserAvatar,
};
