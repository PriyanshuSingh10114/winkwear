import React, { useCallback, useEffect, useState } from "react";
import "./BusinessEnquiries.css";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/+$/, "");

const STATUS_OPTIONS = [
  "New",
  "Contacted",
  "Qualified",
  "Negotiation",
  "Converted",
  "Closed",
];

const getAuthHeaders = () => {
  const headers = { "Content-Type": "application/json" };
  const adminToken = sessionStorage.getItem("auth-token") || localStorage.getItem("auth-token");
  const adminKey = sessionStorage.getItem("admin-api-key") || localStorage.getItem("admin-api-key");
  if (adminToken) headers["auth-token"] = adminToken;
  if (adminKey) headers["x-admin-api-key"] = adminKey;
  return headers;
};

const BusinessEnquiries = () => {
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  const fetchEnquiries = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const qs = filterStatus ? `?status=${encodeURIComponent(filterStatus)}` : "";
      const res = await fetch(`${API_BASE_URL}/api/business-enquiries${qs}`, {
        headers: getAuthHeaders(),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.message || "Admin authentication required to view enquiries.");
        setEnquiries([]);
      } else {
        setEnquiries(Array.isArray(data.enquiries) ? data.enquiries : []);
      }
    } catch {
      setError("Failed to connect to backend API.");
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    fetchEnquiries();
  }, [fetchEnquiries]);

  const handleStatusChange = async (id, status) => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/business-enquiries/${id}/status`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        alert(data.message || "Failed to update status.");
        return;
      }
      setEnquiries((prev) =>
        prev.map((item) => (item._id === id ? { ...item, status } : item))
      );
    } catch {
      alert("Network error while updating enquiry status.");
    }
  };

  return (
    <section className="admin-b2b">
      <div className="admin-b2b-header">
        <h1>Business Enquiries</h1>
        <div className="admin-b2b-controls">
          <select
            aria-label="Filter enquiries by status"
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <button type="button" onClick={fetchEnquiries}>
            Refresh
          </button>
        </div>
      </div>

      {loading && <p className="admin-b2b-msg">Loading enquiries...</p>}
      {!loading && error && <p className="admin-b2b-error">{error}</p>}
      {!loading && !error && enquiries.length === 0 && (
        <p className="admin-b2b-msg">No business enquiries found.</p>
      )}

      {!loading && !error && enquiries.length > 0 && (
        <div className="admin-b2b-table-wrap">
          <table className="admin-b2b-table">
            <thead>
              <tr>
                <th>Business</th>
                <th>Contact</th>
                <th>Type</th>
                <th>Qty</th>
                <th>Requirements</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {enquiries.map((item) => (
                <tr key={item._id}>
                  <td>
                    <strong>{item.businessName}</strong>
                    <br />
                    <small>{new Date(item.createdAt).toLocaleDateString()}</small>
                  </td>
                  <td>
                    {item.contactName}
                    <br />
                    <small>{item.email}</small>
                    {item.phone && (
                      <>
                        <br />
                        <small>{item.phone}</small>
                      </>
                    )}
                  </td>
                  <td>{item.enquiryType}</td>
                  <td>{item.estimatedQuantity}</td>
                  <td className="admin-b2b-req">{item.productRequirements}</td>
                  <td>
                    <select
                      aria-label={`Status for ${item.businessName}`}
                      value={item.status}
                      onChange={(e) => handleStatusChange(item._id, e.target.value)}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

export default BusinessEnquiries;
