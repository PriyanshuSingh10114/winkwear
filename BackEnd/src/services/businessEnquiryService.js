const mongoose = require("mongoose");
const {
  BusinessEnquiry,
  ENQUIRY_TYPES,
  ENQUIRY_STATUSES,
} = require("../models/BusinessEnquiry");
const emailSender = require("../utils/emailSender");
const { escapeHtml } = require("../utils/escapeHtml");
const env = require("../config/env");

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const createHttpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

const createEnquiry = async (payload = {}) => {
  // Honeypot spam trap: silently pretend success for automated bots
  if (typeof payload.website === "string" && payload.website.trim() !== "") {
    return { ignored: true, referenceId: "WW-B2B-OK" };
  }

  const businessName = String(payload.businessName || "").trim();
  const contactName = String(payload.contactName || "").trim();
  const email = String(payload.email || "").trim().toLowerCase();
  const phone = String(payload.phone || "").trim();
  const enquiryType = ENQUIRY_TYPES.includes(payload.enquiryType)
    ? payload.enquiryType
    : "wholesale";
  const productRequirements = String(payload.productRequirements || "").trim();
  const estimatedQuantity = Math.floor(Number(payload.estimatedQuantity));
  const expectedTimeline = String(payload.expectedTimeline || "").trim();
  const additionalNotes = String(payload.additionalNotes || "").trim();

  if (!businessName || businessName.length > 140) {
    throw createHttpError(400, "Please provide a valid business name.");
  }
  if (!contactName || contactName.length > 100) {
    throw createHttpError(400, "Please provide a valid contact person name.");
  }
  if (!EMAIL_REGEX.test(email) || email.length > 160) {
    throw createHttpError(400, "Please provide a valid business email address.");
  }
  if (phone.length > 25) {
    throw createHttpError(400, "Phone number is too long.");
  }
  if (!productRequirements || productRequirements.length < 10) {
    throw createHttpError(
      400,
      "Please describe your product requirements (at least 10 characters)."
    );
  }
  if (
    !Number.isFinite(estimatedQuantity) ||
    estimatedQuantity < 1 ||
    estimatedQuantity > 1000000
  ) {
    throw createHttpError(400, "Please enter a valid estimated quantity (1 or more).");
  }

  const utm = {
    source: String(payload.utm?.source || "").slice(0, 100),
    medium: String(payload.utm?.medium || "").slice(0, 100),
    campaign: String(payload.utm?.campaign || "").slice(0, 100),
  };

  const doc = new BusinessEnquiry({
    businessName,
    contactName,
    email,
    phone,
    enquiryType,
    productRequirements: productRequirements.slice(0, 2000),
    estimatedQuantity,
    expectedTimeline: expectedTimeline.slice(0, 120),
    additionalNotes: additionalNotes.slice(0, 2000),
    status: "New",
    utm,
  });

  await doc.save();

  // Optional non-blocking email notification
  if (env.EMAIL_USER) {
    emailSender
      .sendEmail({
        from: `"Wink & Wear B2B" <${env.EMAIL_USER}>`,
        to: env.EMAIL_USER,
        subject: `New B2B Enquiry (${enquiryType}) — ${escapeHtml(businessName)}`,
        html: `
          <h2>New Business Enquiry</h2>
          <p><strong>Reference:</strong> ${escapeHtml(doc._id)}</p>
          <p><strong>Business:</strong> ${escapeHtml(businessName)}</p>
          <p><strong>Contact:</strong> ${escapeHtml(contactName)} (${escapeHtml(email)})</p>
          <p><strong>Phone:</strong> ${escapeHtml(phone || "Not provided")}</p>
          <p><strong>Type:</strong> ${escapeHtml(enquiryType)}</p>
          <p><strong>Estimated Quantity:</strong> ${escapeHtml(estimatedQuantity)}</p>
          <p><strong>Timeline:</strong> ${escapeHtml(expectedTimeline || "Not specified")}</p>
          <p><strong>Requirements:</strong><br/>${escapeHtml(productRequirements)}</p>
          ${additionalNotes ? `<p><strong>Notes:</strong><br/>${escapeHtml(additionalNotes)}</p>` : ""}
        `,
      })
      .catch((err) => console.error("B2B notification email error:", err.message));
  }

  return {
    referenceId: doc._id,
    status: doc.status,
    enquiryType: doc.enquiryType,
  };
};

const listEnquiries = async (filters = {}) => {
  const query = {};
  if (typeof filters.status === "string" && ENQUIRY_STATUSES.includes(filters.status)) {
    query.status = filters.status;
  }
  return await BusinessEnquiry.find(query).sort({ createdAt: -1 }).limit(200).lean();
};

const updateEnquiryStatus = async (id, status) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw createHttpError(400, "Invalid enquiry ID.");
  }
  if (!ENQUIRY_STATUSES.includes(status)) {
    throw createHttpError(
      400,
      `Invalid status. Allowed: ${ENQUIRY_STATUSES.join(", ")}`
    );
  }
  const updated = await BusinessEnquiry.findByIdAndUpdate(
    id,
    { status },
    { new: true }
  ).lean();
  if (!updated) {
    throw createHttpError(404, "Enquiry not found.");
  }
  return updated;
};

module.exports = {
  createEnquiry,
  listEnquiries,
  updateEnquiryStatus,
  ENQUIRY_TYPES,
  ENQUIRY_STATUSES,
};
