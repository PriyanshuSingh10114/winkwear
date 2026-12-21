const emailSender = require("../utils/emailSender");
const env = require("../config/env");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const subscribe = async (email) => {
  const normalized = String(email || "").trim().toLowerCase();
  if (!normalized || !EMAIL_REGEX.test(normalized)) {
    throw new Error("Email is required");
  }

  const fromAddress = env.EMAIL_USER ? `"Wink & Wear" <${env.EMAIL_USER}>` : undefined;

  const mailOptions = {
    from: fromAddress,
    to: normalized,
    subject: "Thanks for Subscribing to Wink & Wear!",
    text: `Hi,\n\nThanks for subscribing to Wink & Wear!\nYou'll now receive exclusive deals and updates directly to your inbox.\n\nRegards,\nThe Wink & Wear Team`,
  };

  emailSender.sendEmail(mailOptions).catch((err) => {
    console.error("Async Newsletter Email Error:", err.message);
  });
};

module.exports = { subscribe };
