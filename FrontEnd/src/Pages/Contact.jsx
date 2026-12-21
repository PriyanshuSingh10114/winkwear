import React, { useState } from "react";
import { Link } from "react-router-dom";
import "../Pages/CSS/Contact.css";
import SEO from "../Components/SEO/SEO";
import { PAGE_SEO } from "../config/seoConfig";

const Contact = () => {
  const [formData, setFormData] = useState({ name: "", email: "", message: "" });
  const [submitted, setSubmitted] = useState(false);

  const handleChange = (e) => {
    setSubmitted(false);
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const subject = encodeURIComponent(`Customer Enquiry from ${formData.name.trim()}`);
    const body = encodeURIComponent(
      `Name: ${formData.name.trim()}\nEmail: ${formData.email.trim()}\n\n${formData.message.trim()}`
    );
    setSubmitted(true);
    window.location.href = `mailto:support@winkandwear.com?subject=${subject}&body=${body}`;
  };

  return (
    <main className="contact-container">
      <SEO
        title={PAGE_SEO.contact.title}
        description={PAGE_SEO.contact.description}
        canonical={PAGE_SEO.contact.canonical}
      />
      <h1>Contact Us</h1>

      <p className="contact-subtitle">
        We’d love to hear from you. Whether you have a question, feedback, or
        need support, our team is here to help.
      </p>

      <div className="contact-content">
        <div className="contact-info">
          <h2>Customer Support</h2>
          <p>
            Email:{" "}
            <a href="mailto:support@winkandwear.com">
              <strong>support@winkandwear.com</strong>
            </a>
          </p>
          <p>Working Hours: Mon – Sat | 10:00 AM – 6:00 PM IST</p>

          <h2>Business &amp; Partnerships</h2>
          <p>
            For wholesale, bulk purchasing, or corporate gifting enquiries, use our{" "}
            <Link to="/business-enquiries">Business Enquiries form</Link> or email{" "}
            <a href="mailto:support@winkandwear.com?subject=Wholesale%20%2F%20Partnership%20Enquiry">
              support@winkandwear.com
            </a>.
          </p>

          <h2>Location</h2>
          <p>
            Wink &amp; Wear
            <br />
            India
          </p>
        </div>

        <form className="contact-form" onSubmit={handleSubmit}>
          <h2>Send Us a Message</h2>

          <input
            type="text"
            name="name"
            placeholder="Your Name"
            aria-label="Your Name"
            value={formData.name}
            onChange={handleChange}
            required
          />
          <input
            type="email"
            name="email"
            placeholder="Your Email"
            aria-label="Your Email"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <textarea
            name="message"
            placeholder="Your Message"
            aria-label="Your Message"
            rows="5"
            value={formData.message}
            onChange={handleChange}
            required
          />

          <button type="submit">Send Message</button>

          {submitted && (
            <p role="status" style={{ marginTop: "12px", fontSize: "0.9rem" }}>
              Your email app should open with your message addressed to{" "}
              <strong>support@winkandwear.com</strong>.
            </p>
          )}
        </form>
      </div>
    </main>
  );
};

export default Contact;
