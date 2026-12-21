import React, { useContext, useState, useEffect } from "react";
import "./CSS/PlaceOrder.css";
import CartTotal from "../Components/CartTotal/CartTotal";
import razor_pay from "../Components/Assets/razorpay_logo.png";
import stripe_logo from "../Components/Assets/stripe_logo.png";
import { ShopContext } from "../Context/ShopContext";
import { useNavigate } from "react-router-dom";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axios from "axios";
import SEO from "../Components/SEO/SEO";
import CheckoutSteps from "../Components/CheckoutSteps/CheckoutSteps";
import { trackEvent } from "../utils/analytics";

const PlaceOrder = () => {

  const navigate = useNavigate();
  useEffect(() => {
  const token = localStorage.getItem("auth-token");
    if (!token) {
      navigate("/login");
    }
  }, [navigate]);

  const {
    clearCart,
    cartItems,
    getOrderSummary,
    all_product, 
  } = useContext(ShopContext);

  const orderSummary = getOrderSummary();

  const [method, setMethod] = useState("cod");
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check for Stripe cancellation redirect on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("cancelled") === "true") {
      toast.info("Stripe checkout was cancelled. Your cart items have been preserved.", {
        position: "top-center",
        autoClose: 4000,
      });
    } else {
      trackEvent("checkout_initiated", { total: orderSummary.total });
    }
  }, [orderSummary.total]);

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    street: "",
    city: "",
    state: "",
    zipCode: "",
    country: "India",
    phone: "",
  });

  /* ================= PINCODE HANDLER ================= */
  const handlePincodeChange = async (e) => {
    const value = e.target.value.replace(/\D/g, "");
    setFormData((prev) => ({ ...prev, zipCode: value }));

    if (!/^\d{6}$/.test(value)) return;

    try {
      setPincodeLoading(true);
      const res = await axios.get(
        `${import.meta.env.VITE_API_BACKEND_URL}/api/pincode/${value}`
      );

      if (res.data.success) {
        setFormData((prev) => ({
          ...prev,
          city: res.data.city || prev.city,
          state: res.data.state || prev.state,
          country: res.data.country || "India",
        }));
      }
    } catch {
      toast.error("Invalid or unsupported pincode", {
        position: "top-center",
      });
    } finally {
      setPincodeLoading(false);
    }
  };

  /* ================= INPUT HANDLER ================= */
  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  /* ================= VALIDATION ================= */
  const isFormValid = () => {
    const required = [
      "firstName",
      "lastName",
      "email",
      "street",
      "phone",
      "zipCode",
    ];

    return required.every((f) => formData[f]?.trim() !== "");
  };

  /* ================= PLACE ORDER ================= */
  const handlePlaceOrder = async () => {
    const token = localStorage.getItem("auth-token");
    if (!token) {
      toast.error("Please login first");
      navigate("/login");
      return;
    }
    if (!isFormValid()) {
      toast.error("Please fill all required fields.", {
        position: "top-center",
      });
      return;
    }

    // ✅ SAFE PRODUCT LIST
    const productList = Array.isArray(all_product) ? all_product : [];

    // ✅ BUILD FULL PRODUCT SNAPSHOT
    const items = Object.keys(cartItems || {})
      .filter((id) => cartItems[id] > 0)
      .map((id) => {
        const product = productList.find(
          (p) => String(p.id) === String(id)
        );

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
      toast.error("Invalid order amount.", {
        position: "top-center",
      });
      return;
    }

    if (method === "razorpay") {
      toast.error("Razorpay gateway is not enabled yet.", {
        position: "top-center",
      });
      return;
    }

    try {
      setIsSubmitting(true);

      // STRIPE HOSTED CHECKOUT FLOW
      if (method === "stripe") {
        const res = await axios.post(
          `${import.meta.env.VITE_API_BACKEND_URL}/api/payment/create-checkout-session`,
          {
            email: formData.email,
            name: `${formData.firstName} ${formData.lastName}`.trim(),
            items,
            couponCode: orderSummary.appliedCode || "",
            address: {
              name: `${formData.firstName} ${formData.lastName}`.trim(),
              phone: formData.phone,
              street: formData.street,
              city: formData.city,
              state: formData.state,
              pincode: formData.zipCode,
              country: formData.country || "India",
            },
          },
          {
            headers: {
              "auth-token": token,
            },
          }
        );

        if (res.data?.url) {
          // Redirect to Stripe Hosted Checkout
          window.location.href = res.data.url;
          return;
        } else {
          throw new Error("Failed to retrieve checkout redirect URL");
        }
      }

      // CASH ON DELIVERY (COD) FLOW
      await axios.post(
        `${import.meta.env.VITE_API_BACKEND_URL}/api/orders/placeorder`,
        {
          email: formData.email,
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
            phone: formData.phone,
            street: formData.street,
            city: formData.city,
            state: formData.state,
            pincode: formData.zipCode,
            country: formData.country || "India",
          },
        },
        {
          headers: {
            "auth-token": token,
          },
        }
      );

      toast.success("Order placed successfully!", {
        position: "top-center",
        autoClose: 1500,
      });

      clearCart();
      navigate("/orders");
    } catch (error) {
      console.error("[CHECKOUT ERROR]", error);
      toast.error(
        error.response?.data?.message || error.message || "Order failed. Please try again.",
        { position: "top-center" }
      );
    } finally {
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

          <div className="payment-method-selection">
            <div
              className={`payment-option ${
                method === "stripe" ? "selected" : ""
              }`}
              onClick={() => setMethod("stripe")}
            >
              <img src={stripe_logo} alt="Stripe" />
              <span>Pay with Card (Stripe)</span>
            </div>

            <div
              className={`payment-option ${
                method === "cod" ? "selected" : ""
              }`}
              onClick={() => setMethod("cod")}
            >
              <span>Cash on Delivery</span>
            </div>

            <div className="payment-option disabled">
              <img src={razor_pay} alt="Razorpay" />
              <span>Razorpay (Coming Soon)</span>
            </div>
          </div>

          <div className="place-order">
            <button 
              onClick={handlePlaceOrder} 
              disabled={isSubmitting}
              className={isSubmitting ? "loading" : ""}
            >
              {isSubmitting
                ? "Creating secure checkout..."
                : method === "stripe"
                ? "Proceed to Stripe Payment"
                : "Place Order"}
            </button>
          </div>
        </div>
      </div>
      </div>
    </>
  );
};

export default PlaceOrder;
