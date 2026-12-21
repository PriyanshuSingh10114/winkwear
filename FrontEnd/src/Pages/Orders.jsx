import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import apiClient, { clearAuthSession, getAuthToken } from "../services/api";
import { formatPrice } from "../utils/formatPrice";
import "./CSS/Orders.css";
import SEO from "../Components/SEO/SEO";

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setError("Please login to view your orders.");
      setLoading(false);
      return;
    }

    apiClient
      .get("/api/orders/myorders")
      .then((res) => setOrders(Array.isArray(res.data) ? res.data : []))
      .catch((err) => {
        if (err.response?.status === 401) {
          clearAuthSession();
          setError(
            err.response?.data?.message || "Your session has expired. Please log in again."
          );
          return;
        }
        setError("Unable to load your orders right now.");
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="orders-page"><SEO title="My Orders | Wink & Wear" robots="noindex, nofollow" />Loading...</div>;

  if (error)
    return (
      <div className="orders-page">
        <SEO title="My Orders | Wink & Wear" robots="noindex, nofollow" />
        <p>{error}</p>
        <Link to="/login" className="view-btn">Go to Login →</Link>
      </div>
    );

  if (!orders.length)
    return (
      <div className="orders-page">
        <SEO title="My Orders | Wink & Wear" robots="noindex, nofollow" />
        <p>No orders found yet.</p>
        <Link to="/products" className="view-btn">Browse Products →</Link>
      </div>
    );

  return (
    <div className="orders-page">
      <SEO title="My Orders | Wink & Wear" robots="noindex, nofollow" />

      <h2>My Orders</h2>

      {orders.map((order) => (
        <div key={order._id} className="order-card">
          <div className="order-top">
            <div>
              <p><strong>Order ID:</strong> {order._id}</p>
              <p>{new Date(order.createdAt).toDateString()}</p>
            </div>

            <span className={`status ${order.status.toLowerCase()}`}>
              {order.status}
            </span>
          </div>

          {/* ITEMS PREVIEW */}
          <div className="order-items-preview">
            {order.items.slice(0, 3).map((item, i) => (
              <div key={i} className="item-preview">
                <p className="preview-name">{item.name}</p>
                <p className="preview-qty">Qty: {item.quantity}</p>
              </div>
            ))}

            {order.items.length > 3 && (
              <p className="more-items">
                +{order.items.length - 3} more items
              </p>
            )}
          </div>


          <div className="order-footer">
            <p className="total">{formatPrice(order.total)}</p>
            <Link to={`/orders/${order._id}`} className="view-btn">
              View Details →
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
};

export default Orders;
