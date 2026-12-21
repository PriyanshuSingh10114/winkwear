const nodemailer = require("nodemailer");
const env = require("../config/env");

let transporter = null;

if (env.EMAIL_USER && env.EMAIL_PASS) {
  transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: env.EMAIL_USER,
      pass: env.EMAIL_PASS,
    },
  });
} else {
  console.warn(
    "⚠️ EMAIL_USER / EMAIL_PASS not configured. Outbound emails will be skipped."
  );
}

const sendEmail = async (mailOptions) => {
  if (!transporter) {
    console.warn("[EMAIL] Skipping outbound email: transporter not configured.");
    return false;
  }
  try {
    await transporter.sendMail({
      ...mailOptions,
      from: mailOptions.from || `"Wink & Wear" <${env.EMAIL_USER}>`,
    });
    return true;
  } catch (err) {
    console.error("Email sending error:", err.message);
    throw err;
  }
};

module.exports = { sendEmail, transporter };
