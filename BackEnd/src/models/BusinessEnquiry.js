const mongoose = require("mongoose");

const ENQUIRY_TYPES = [
  "wholesale",
  "bulk_order",
  "corporate_gifting",
  "partnership",
  "custom_order",
  "consultation",
];

const ENQUIRY_STATUSES = [
  "New",
  "Contacted",
  "Qualified",
  "Negotiation",
  "Converted",
  "Closed",
];

const BusinessEnquirySchema = new mongoose.Schema(
  {
    businessName: { type: String, required: true, trim: true, maxlength: 140 },
    contactName: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 160,
    },
    phone: { type: String, default: "", trim: true, maxlength: 25 },
    enquiryType: {
      type: String,
      enum: ENQUIRY_TYPES,
      default: "wholesale",
    },
    productRequirements: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    estimatedQuantity: { type: Number, required: true, min: 1, max: 1000000 },
    expectedTimeline: { type: String, default: "", trim: true, maxlength: 120 },
    additionalNotes: { type: String, default: "", trim: true, maxlength: 2000 },
    status: {
      type: String,
      enum: ENQUIRY_STATUSES,
      default: "New",
      index: true,
    },
    utm: {
      source: { type: String, default: "", maxlength: 100 },
      medium: { type: String, default: "", maxlength: 100 },
      campaign: { type: String, default: "", maxlength: 100 },
    },
  },
  { timestamps: true }
);

BusinessEnquirySchema.index({ createdAt: -1, status: 1 });

const BusinessEnquiry = mongoose.model("BusinessEnquiry", BusinessEnquirySchema);

module.exports = {
  BusinessEnquiry,
  ENQUIRY_TYPES,
  ENQUIRY_STATUSES,
};
