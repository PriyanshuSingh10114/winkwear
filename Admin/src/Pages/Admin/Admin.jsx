import React, { useState } from 'react';
import './Admin.css';
import Sidebar from '../../Components/Sidebar/Sidebar';
import { Routes, Route, Navigate } from 'react-router-dom';
import AddProduct from '../../Components/AddProduct/AddProduct';
import ListProduct from '../../Components/ListProduct/ListProduct';
import BusinessEnquiries from '../../Components/BusinessEnquiries/BusinessEnquiries';

const Admin = () => {
  const [adminKey, setAdminKey] = useState(
    () => sessionStorage.getItem('admin-api-key') || ''
  );
  const [keyInput, setKeyInput] = useState('');

  const saveKey = (e) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    if (!cleaned) return;
    sessionStorage.setItem('admin-api-key', cleaned);
    setAdminKey(cleaned);
    setKeyInput('');
  };

  const clearKey = () => {
    sessionStorage.removeItem('admin-api-key');
    localStorage.removeItem('admin-api-key');
    setAdminKey('');
  };

  return (
    <div className="admin">
      <Sidebar />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            padding: '10px 20px',
            borderBottom: '1px solid #e5e7eb',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: '10px',
            background: '#f9fafb',
          }}
        >
          {adminKey ? (
            <>
              <span style={{ fontSize: '13px', color: '#15803d' }}>
                Admin API key set for this session.
              </span>
              <button type="button" onClick={clearKey}>
                Clear Key
              </button>
            </>
          ) : (
            <form
              onSubmit={saveKey}
              style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}
            >
              <input
                type="password"
                placeholder="Enter Admin API key (session only)"
                aria-label="Admin API key"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #d1d5db' }}
              />
              <button type="submit">Unlock Admin Actions</button>
            </form>
          )}
        </div>

        <Routes>
          <Route path="/" element={<Navigate to="/listproduct" replace />} />
          <Route path="/addproduct" element={<AddProduct />} />
          <Route path="/listproduct" element={<ListProduct />} />
          <Route path="/businessenquiries" element={<BusinessEnquiries />} />
        </Routes>
      </div>
    </div>
  );
};

export default Admin;
