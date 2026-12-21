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
}

const isEmailConfigured = () => Boolean(transporter);

const sendEmail = async (mailOptions) => {
  if (!transporter) {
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

module.exports = { sendEmail, transporter, isEmailConfigured };
