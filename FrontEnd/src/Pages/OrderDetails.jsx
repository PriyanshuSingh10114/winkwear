import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { toast } from "react-toastify";
import { formatPrice } from "../utils/formatPrice";
import "./CSS/OrderDetails.css";
import SEO from "../Components/SEO/SEO";

const OrderDetails = () => {

  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelLoading, setCancelLoading] = useState(false);

  /* ================= FETCH ORDER ================= */
  useEffect(() => {
    const token = localStorage.getItem("auth-token");
    if (!token) {
      toast.error("Please log in to view this order.");
      navigate("/login", { state: { from: `/orders/${orderId}` }, replace: true });
      return;
    }

    const fetchOrder = async () => {
      try {
        const res = await axios.get(
          `${import.meta.env.VITE_API_BACKEND_URL}/api/orders/${orderId}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              "auth-token": token,
            },
          }
        );
        setOrder(res.data);
      } catch (err) {
        if (err.response?.status === 401) {
          localStorage.removeItem("auth-token");
          localStorage.removeItem("user");
          toast.error("Your session has expired. Please log in again.");
          navigate("/login", { state: { from: `/orders/${orderId}` }, replace: true });
          return;
        }
        toast.error("Unable to load order");
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId, navigate]);

  /* ================= CANCEL ORDER ================= */
  const handleCancelOrder = async () => {
    if (!window.confirm("Are you sure you want to cancel this order?")) return;

    try {
      setCancelLoading(true);
      const token = localStorage.getItem("auth-token");
      await axios.put(
        `${import.meta.env.VITE_API_BACKEND_URL}/api/orders/cancel/${orderId}`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "auth-token": token,
          },
        }
      );

      toast.success("Order cancelled successfully");
      navigate("/orders");
    } catch {
      toast.error("Order cannot be cancelled");
    } finally {
      setCancelLoading(false);
    }
  };

  /* ================= UI STATES ================= */
  if (loading) {
    return <div className="order-details">Loading order...</div>;
  }

  if (!order) {
    return <div className="order-details">Order not found</div>;
  }

  return (
    <div className="order-details">
      <SEO title="Order Details | Wink & Wear" robots="noindex, nofollow" />
      <h2>Order Details</h2>

      {/* ================= META ================= */}
      <div className="order-meta">
        <p><strong>Order ID:</strong> {order._id}</p>
        <p><strong>Status:</strong> {order.status}</p>
        <p><strong>Payment Method:</strong> {order.paymentMethod === "COD" ? "Cash on Delivery" : order.paymentMethod}</p>
        <p><strong>Payment Status:</strong> {order.paymentStatus ? order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1) : "Pending"}</p>
        <p>
          <strong>Placed On:</strong>{" "}
          {new Date(order.createdAt).toDateString()}
        </p>
      </div>

      {/* ================= TRACKING ================= */}
      <h3>Order Tracking</h3>
      <div className="tracking">
        {order.tracking.map((step, index) => (
          <div key={index} className="step done">
            <span>{step.step}</span>
            <small>{new Date(step.date).toLocaleString()}</small>
          </div>
        ))}
      </div>

      {/* ================= ITEMS ================= */}
      <h3>Items Ordered</h3>
      <div className="order-items">
        {order.items.map((item, index) => (
          <div key={index} className="order-item">
            <p className="item-name">{item.name}</p>
            <p className="item-meta">
              Qty: {item.quantity} • {formatPrice(item.price)}
            </p>
          </div>
        ))}
      </div>


      {/* ================= ADDRESS ================= */}
      <h3>Delivery Address</h3>
      <div className="address-box">
        <p>{order.address.name}</p>
        <p>{order.address.street}</p>
        <p>
          {order.address.city}, {order.address.state} –{" "}
          {order.address.pincode}
        </p>
        <p>{order.address.country}</p>
        <p>📞 {order.address.phone}</p>
      </div>

      {/* ================= TOTAL ================= */}
      <div className="order-total">
        <strong>Total Amount:</strong> {formatPrice(order.total)}
      </div>

      {/* ================= CANCEL ================= */}
      {(order.status === "Placed" || order.status === "Processing") && (
        <button
          className="cancel-btn"
          onClick={handleCancelOrder}
          disabled={cancelLoading}
        >
          ❌ {cancelLoading ? "Cancelling..." : "Cancel Order"}
        </button>
      )}
    </div>
  );
};

export default OrderDetails;
