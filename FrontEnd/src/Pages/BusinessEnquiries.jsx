import React, { useState } from "react";
import axios from "axios";
import { FaBuilding, FaCheckCircle, FaBoxes, FaGift, FaHandshake } from "react-icons/fa";
import SEO from "../Components/SEO/SEO";
import { PAGE_SEO } from "../config/seoConfig";
import { getStoredUtm, trackEvent } from "../utils/analytics";
import "./CSS/BusinessEnquiries.css";

const ENQUIRY_OPTIONS = [
  { value: "wholesale", label: "Wholesale Enquiry" },
  { value: "bulk_order", label: "Bulk Purchasing" },
  { value: "corporate_gifting", label: "Corporate Gifting" },
  { value: "partnership", label: "Business Partnership" },
  { value: "custom_order", label: "Custom Order Requirements" },
  { value: "consultation", label: "General Consultation Request" },
];

const INITIAL_FORM = {
  businessName: "",
  contactName: "",
  email: "",
  phone: "",
  enquiryType: "wholesale",
  productRequirements: "",
  estimatedQuantity: "",
  expectedTimeline: "",
  additionalNotes: "",
  website: "", // honeypot spam field
};

const BusinessEnquiries = () => {
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);

  const handleChange = (e) => {
    setError("");
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const qty = Number(form.estimatedQuantity);
    if (!Number.isFinite(qty) || qty < 1) {
      setError("Please enter a valid estimated quantity (1 or more).");
      return;
    }

    try {
      setSubmitting(true);
      const apiBase = (import.meta.env.VITE_API_BACKEND_URL || "").replace(/\/+$/, "");
      const res = await axios.post(`${apiBase}/api/business-enquiries`, {
        ...form,
        estimatedQuantity: Math.floor(qty),
        utm: getStoredUtm(),
      });

      if (res.data?.success) {
        setConfirmation({
          referenceId: res.data.referenceId,
          message:
            res.data.message ||
            "Your business enquiry has been received. Our team will review and respond.",
        });
        trackEvent("business_enquiry_submitted", {
          enquiry_type: form.enquiryType,
          estimated_quantity: Math.floor(qty),
        });
        setForm(INITIAL_FORM);
      } else {
        setError(res.data?.message || "Could not submit your enquiry. Please try again.");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to submit right now. Please try again or email support@winkandwear.com."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="b2b-page">
      <SEO
        title={PAGE_SEO.businessEnquiries.title}
        description={PAGE_SEO.businessEnquiries.description}
        canonical={PAGE_SEO.businessEnquiries.canonical}
      />

      <section className="b2b-hero" aria-labelledby="b2b-heading">
        <span className="b2b-eyebrow">NEW B2B ENQUIRY CAPABILITY</span>
        <h1 id="b2b-heading">Bulk Orders &amp; Business Partnerships</h1>
        <p className="b2b-lead">
          Wink &amp; Wear is a direct-to-consumer fashion storefront. We now accept
          business enquiries for wholesale lots, bulk apparel orders, corporate
          gifting, and brand collaborations. Submit your requirements below and we
          will follow up directly.
        </p>
      </section>

      <section className="b2b-pillars" aria-label="Enquiry categories">
        <div className="b2b-pillar-card">
          <FaBoxes aria-hidden="true" />
          <h2>Wholesale &amp; Bulk</h2>
          <p>Share target styles, size breakdowns, and estimated quantities.</p>
        </div>
        <div className="b2b-pillar-card">
          <FaGift aria-hidden="true" />
          <h2>Corporate Gifting</h2>
          <p>Explore apparel sets tailored for teams, events, and seasonal hampers.</p>
        </div>
        <div className="b2b-pillar-card">
          <FaHandshake aria-hidden="true" />
          <h2>Partnerships</h2>
          <p>Discuss retail collaborations, creator capsules, or custom sourcing.</p>
        </div>
      </section>

      <section className="b2b-form-section" aria-labelledby="b2b-form-heading">
        <div className="b2b-form-card">
          <div className="b2b-form-header">
            <FaBuilding aria-hidden="true" />
            <h2 id="b2b-form-heading">Submit a Business Enquiry</h2>
          </div>

          {confirmation ? (
            <div className="b2b-confirmation" role="status">
              <FaCheckCircle aria-hidden="true" />
              <h3>Enquiry Received</h3>
              <p>{confirmation.message}</p>
              {confirmation.referenceId && (
                <p className="b2b-ref">
                  Reference ID: <strong>{confirmation.referenceId}</strong>
                </p>
              )}
              <button
                type="button"
                className="b2b-submit-btn"
                onClick={() => setConfirmation(null)}
              >
                Submit Another Enquiry
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="b2b-form" noValidate>
              {/* Honeypot field hidden from assistive tech and users */}
              <div className="b2b-honeypot" aria-hidden="true">
                <label htmlFor="b2b-website">Website</label>
                <input
                  id="b2b-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={handleChange}
                />
              </div>

              <div className="b2b-grid-2">
                <div className="b2b-field">
                  <label htmlFor="b2b-businessName">Business Name *</label>
                  <input
                    id="b2b-businessName"
                    name="businessName"
                    type="text"
                    required
                    maxLength={140}
                    autoComplete="organization"
                    placeholder="e.g. Acme Apparel Pvt. Ltd."
                    value={form.businessName}
                    onChange={handleChange}
                  />
                </div>

                <div className="b2b-field">
                  <label htmlFor="b2b-contactName">Contact Person *</label>
                  <input
                    id="b2b-contactName"
                    name="contactName"
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    placeholder="Full name"
                    value={form.contactName}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="b2b-grid-2">
                <div className="b2b-field">
                  <label htmlFor="b2b-email">Business Email *</label>
                  <input
                    id="b2b-email"
                    name="email"
                    type="email"
                    required
                    maxLength={160}
                    autoComplete="email"
                    inputMode="email"
                    placeholder="name@company.com"
                    value={form.email}
                    onChange={handleChange}
                  />
                </div>

                <div className="b2b-field">
                  <label htmlFor="b2b-phone">Phone Number</label>
                  <input
                    id="b2b-phone"
                    name="phone"
                    type="tel"
                    maxLength={25}
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="+91 ..."
                    value={form.phone}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="b2b-grid-3">
                <div className="b2b-field">
                  <label htmlFor="b2b-enquiryType">Enquiry Type *</label>
                  <select
                    id="b2b-enquiryType"
                    name="enquiryType"
                    value={form.enquiryType}
                    onChange={handleChange}
                  >
                    {ENQUIRY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="b2b-field">
                  <label htmlFor="b2b-estimatedQuantity">Estimated Quantity *</label>
                  <input
                    id="b2b-estimatedQuantity"
                    name="estimatedQuantity"
                    type="number"
                    min={1}
                    max={1000000}
                    inputMode="numeric"
                    required
                    placeholder="e.g. 50"
                    value={form.estimatedQuantity}
                    onChange={handleChange}
                  />
                </div>

                <div className="b2b-field">
                  <label htmlFor="b2b-expectedTimeline">Expected Timeline</label>
                  <input
                    id="b2b-expectedTimeline"
                    name="expectedTimeline"
                    type="text"
                    maxLength={120}
                    placeholder="e.g. Within 4 weeks"
                    value={form.expectedTimeline}
                    onChange={handleChange}
                  />
                </div>
              </div>

              <div className="b2b-field">
                <label htmlFor="b2b-productRequirements">Product Requirements *</label>
                <textarea
                  id="b2b-productRequirements"
                  name="productRequirements"
                  rows={4}
                  required
                  minLength={10}
                  maxLength={2000}
                  placeholder="Describe categories, styles, colors, or size distribution..."
                  value={form.productRequirements}
                  onChange={handleChange}
                />
              </div>

              <div className="b2b-field">
                <label htmlFor="b2b-additionalNotes">Additional Requirements</label>
                <textarea
                  id="b2b-additionalNotes"
                  name="additionalNotes"
                  rows={3}
                  maxLength={2000}
                  placeholder="Branding, packaging, shipping location, or consultation notes..."
                  value={form.additionalNotes}
                  onChange={handleChange}
                />
              </div>

              {error && (
                <p className="b2b-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="b2b-submit-btn"
                disabled={submitting}
              >
                {submitting ? "Submitting..." : "Submit Business Enquiry"}
              </button>
            </form>
          )}
        </div>
      </section>
    </main>
  );
};

export default BusinessEnquiries;
