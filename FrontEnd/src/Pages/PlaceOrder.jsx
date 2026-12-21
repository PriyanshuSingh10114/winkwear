import React, { useContext, useState, useEffect, useRef } from "react";
import "./CSS/PlaceOrder.css";
import CartTotal from "../Components/CartTotal/CartTotal";
import { ShopContext } from "../Context/ShopContext";
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axios from "axios";
import SEO from "../Components/SEO/SEO";
import CheckoutSteps from "../Components/CheckoutSteps/CheckoutSteps";
import { trackEvent } from "../utils/analytics";

const CHECKOUT_DRAFT_KEY = "ww_checkout_draft_v1";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PIN_REGEX = /^[1-9]\d{5}$/;

const loadDraft = () => {
  const empty = {
    firstName: "",
    lastName: "",
    email: "",
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "India",
    phone: "",
  };
  try {
    const raw = sessionStorage.getItem(CHECKOUT_DRAFT_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? { ...empty, ...parsed } : empty;
  } catch {
    return empty;
  }
};

const PlaceOrder = () => {
  const navigate = useNavigate();
  const submitLockRef = useRef(false);

  useEffect(() => {
    const token = localStorage.getItem("auth-token");
    if (!token) {
      navigate("/login", { state: { from: "/place-order" }, replace: true });
    }
  }, [navigate]);

  const { clearCart, cartItems, getOrderSummary, all_product } = useContext(ShopContext);
  const orderSummary = getOrderSummary();

  const [method, setMethod] = useState("cod");
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [paymentConfig, setPaymentConfig] = useState({
    codAvailable: true,
    cashfreeEnabled: false,
    upiQrEnabled: false,
  });

  const [formData, setFormData] = useState(loadDraft);

  /* ================= PERSIST CHECKOUT DRAFT ================= */
  useEffect(() => {
    try {
      sessionStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(formData));
    } catch {
      // Ignore storage restrictions
    }
  }, [formData]);

  /* ================= FETCH PAYMENT CAPABILITIES ================= */
  useEffect(() => {
    const apiBase = (import.meta.env.VITE_API_BACKEND_URL || "").replace(/\/+$/, "");
    axios
      .get(`${apiBase}/api/payments/config`, { timeout: 5000 })
      .then((res) => {
        if (res.data?.success) {
          setPaymentConfig({
            codAvailable: res.data.codAvailable !== false,
            cashfreeEnabled: Boolean(res.data.cashfreeEnabled),
            upiQrEnabled: Boolean(res.data.upiQrEnabled),
          });
        }
      })
      .catch(() => {
        // Safe fallback: only Cash on Delivery stays available
        setPaymentConfig({
          codAvailable: true,
          cashfreeEnabled: false,
          upiQrEnabled: false,
        });
      });
  }, []);

  /* ================= PINCODE HANDLER ================= */
  const handlePincodeChange = async (e) => {
    const value = e.target.value.replace(/\D/g, "").slice(0, 6);
    setFormData((prev) => ({ ...prev, zipCode: value }));

    if (value.length < 6) return;
    if (!INDIAN_PIN_REGEX.test(value)) {
      toast.error("Please enter a valid 6-digit Indian PIN code (cannot start with 0).", {
        position: "top-center",
      });
      return;
    }

    try {
      setPincodeLoading(true);
      const apiBase = (import.meta.env.VITE_API_BACKEND_URL || "").replace(/\/+$/, "");
      const res = await axios.get(`${apiBase}/api/pincode/${value}`, { timeout: 6000 });

      if (res.data.success) {
        setFormData((prev) => ({
          ...prev,
          city: res.data.city || prev.city,
          state: res.data.state || prev.state,
          country: res.data.country || "India",
        }));
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          "Postal verification service is temporarily unavailable.",
        { position: "top-center" }
      );
    } finally {
      setPincodeLoading(false);
    }
  };

  /* ================= INPUT HANDLER ================= */
  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  /* ================= VALIDATION ================= */
  const getValidationError = () => {
    const required = [
      ["firstName", "First name"],
      ["lastName", "Last name"],
      ["email", "Email address"],
      ["street", "Street address"],
      ["zipCode", "PIN code"],
      ["phone", "Phone number"],
    ];
    for (const [field, label] of required) {
      if (!formData[field]?.trim()) return `Please enter your ${label}.`;
    }
    if (!EMAIL_REGEX.test(formData.email.trim())) {
      return "Please enter a valid email address.";
    }
    if (!INDIAN_PIN_REGEX.test(formData.zipCode.trim())) {
      return "Please enter a valid 6-digit Indian PIN code (cannot start with 0).";
    }
    if (formData.phone.replace(/\D/g, "").length < 10) {
      return "Please enter a valid 10-digit phone number.";
    }
    return "";
  };

  /* ================= PLACE ORDER ================= */
  const handlePlaceOrder = async () => {
    if (submitLockRef.current || isSubmitting) return;

    const token = localStorage.getItem("auth-token");
    if (!token) {
      toast.error("Please log in to place your order.", { position: "top-center" });
      navigate("/login", { state: { from: "/place-order" }, replace: true });
      return;
    }

    const validationError = getValidationError();
    if (validationError) {
      toast.error(validationError, { position: "top-center" });
      return;
    }

    if (method !== "cod") {
      toast.info("This payment method is coming soon. Please choose Cash on Delivery.", {
        position: "top-center",
      });
      return;
    }

    const productList = Array.isArray(all_product) ? all_product : [];
    const items = Object.keys(cartItems || {})
      .filter((id) => cartItems[id] > 0)
      .map((id) => {
        const product = productList.find((p) => String(p.id) === String(id));
        if (!product) return null;
        return {
          productId: product.id,
          name: product.name,
          price: Number(product.new_price),
          image: product.images || product.image || "",
          quantity: cartItems[id],
        };
      })
      .filter(Boolean);

    if (!items.length) {
      toast.error("Your cart is empty or products are still loading.", {
        position: "top-center",
      });
      return;
    }

    if (orderSummary.total <= 0) {
      toast.error("Invalid order amount.", { position: "top-center" });
      return;
    }

    try {
      submitLockRef.current = true;
      setIsSubmitting(true);
      trackEvent("checkout_initiated", { total: orderSummary.total, method: "COD" });

      const apiBase = (import.meta.env.VITE_API_BACKEND_URL || "").replace(/\/+$/, "");
      const res = await axios.post(
        `${apiBase}/api/orders/placeorder`,
        {
          email: formData.email.trim(),
          name: `${formData.firstName} ${formData.lastName}`.trim(),
          items,
          couponCode: orderSummary.appliedCode || "",
          order: {
            subtotal: orderSummary.subtotal,
            shipping: orderSummary.shipping,
            total: orderSummary.total,
            paymentMethod: "COD",
          },
          address: {
            name: `${formData.firstName} ${formData.lastName}`.trim(),
            phone: formData.phone.trim(),
            street: formData.street.trim(),
            city: formData.city.trim(),
            state: formData.state.trim(),
            pincode: formData.zipCode.trim(),
            country: formData.country.trim() || "India",
          },
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "auth-token": token,
          },
          timeout: 15000,
        }
      );

      if (!res.data?.success) {
        throw new Error(res.data?.message || "Order could not be placed.");
      }

      toast.success("Order placed successfully! Payment is due on delivery.", {
        position: "top-center",
        autoClose: 1800,
      });

      try {
        sessionStorage.removeItem(CHECKOUT_DRAFT_KEY);
      } catch {
        // Ignore storage errors
      }
      clearCart();
      navigate(res.data.orderId ? `/orders/${res.data.orderId}` : "/orders", {
        state: { justPlaced: true },
      });
    } catch (error) {
      const status = error.response?.status;
      const serverMessage =
        error.response?.data?.message || error.response?.data?.errors;

      if (status === 401) {
        localStorage.removeItem("auth-token");
        localStorage.removeItem("user");
        toast.error(
          serverMessage || "Your session has expired. Please log in again to complete your order.",
          { position: "top-center" }
        );
        navigate("/login", { state: { from: "/place-order" }, replace: true });
        return;
      }

      toast.error(
        serverMessage || error.message || "Order failed. Please try again.",
        { position: "top-center" }
      );
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <CheckoutSteps activeStep={2} />
      <div className="place-order-container">
        <SEO title="Checkout | Wink & Wear" robots="noindex, nofollow" />
        <ToastContainer />

        {/* LEFT */}
        <div className="left-side">
          <h2>Delivery Information</h2>

          <div className="input-group">
            <input
              className="input-box"
              placeholder="First Name"
              name="firstName"
              value={formData.firstName}
              onChange={handleChange}
            />
            <input
              className="input-box"
              placeholder="Last Name"
              name="lastName"
              value={formData.lastName}
              onChange={handleChange}
            />
          </div>

          <input
            className="input-box"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="Email Address"
            name="email"
            value={formData.email}
            onChange={handleChange}
          />

          <input
            className="input-box"
            placeholder="Street Address"
            name="street"
            value={formData.street}
            onChange={handleChange}
          />

          <div className="input-group">
            <input
              className="input-box"
              placeholder={pincodeLoading ? "Detecting city..." : "City"}
              name="city"
              value={formData.city}
              onChange={handleChange}
            />
            <input
              className="input-box"
              placeholder={pincodeLoading ? "Detecting state..." : "State"}
              name="state"
              value={formData.state}
              onChange={handleChange}
            />
          </div>

          <div className="input-group">
            <input
              className="input-box"
              type="text"
              inputMode="numeric"
              autoComplete="postal-code"
              placeholder="Pincode"
              name="zipCode"
              value={formData.zipCode}
              onChange={handlePincodeChange}
              maxLength={6}
            />
            <input
              className="input-box"
              autoComplete="country-name"
              placeholder="Country"
              name="country"
              value={formData.country}
              onChange={handleChange}
            />
          </div>

          <input
            className="input-box"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="Phone Number"
            name="phone"
            value={formData.phone}
            onChange={handleChange}
          />
        </div>

        {/* RIGHT */}
        <div className="right-side">
          <h2>Order Summary</h2>

          <div className="summary-card">
            <CartTotal />
          </div>

          <div className="payment-method">
            <h4>Payment Method</h4>

            <div className="payment-method-selection" role="radiogroup" aria-label="Payment Method">
              <button
                type="button"
                role="radio"
                aria-checked={method === "cod"}
                className={`payment-option ${method === "cod" ? "selected" : ""}`}
                onClick={() => setMethod("cod")}
              >
                <div className="payment-option-copy">
                  <span className="payment-option-title">Cash on Delivery</span>
                  <span className="payment-option-sub">Pay in cash or UPI upon delivery</span>
                </div>
                <span className="payment-badge available">Available</span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={false}
                disabled
                aria-disabled="true"
                className="payment-option disabled"
              >
                <div className="payment-option-copy">
                  <span className="payment-option-title">Online Payment (Cashfree)</span>
                  <span className="payment-option-sub">
                    UPI, Cards &amp; Netbanking
                  </span>
                </div>
                <span className="payment-badge soon">
                  {paymentConfig.cashfreeEnabled ? "Sandbox Setup" : "Coming Soon"}
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={false}
                disabled
                aria-disabled="true"
                className="payment-option disabled"
              >
                <div className="payment-option-copy">
                  <span className="payment-option-title">UPI QR Payment</span>
                  <span className="payment-option-sub">
                    Dynamic verified QR code checkout
                  </span>
                </div>
                <span className="payment-badge soon">
                  {paymentConfig.upiQrEnabled ? "Sandbox Setup" : "Coming Soon"}
                </span>
              </button>
            </div>

            <div className="place-order">
              <button
                type="button"
                onClick={handlePlaceOrder}
                disabled={isSubmitting || method !== "cod"}
                className={isSubmitting ? "loading" : ""}
              >
                {isSubmitting ? "Placing your order..." : "Place Order (Cash on Delivery)"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PlaceOrder;
