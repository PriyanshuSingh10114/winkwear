import { createContext, useEffect, useState } from "react";
import all_product_local from "../Components/Assets/all_product";
import { toast } from "react-toastify";
import { trackEvent } from "../utils/analytics";
import "./ShopContext.css";

export const ShopContext = createContext(null);

/* ================= CONFIG ================= */
const MAX_QTY_PER_PRODUCT = 10;
const CART_STORAGE_KEY = "ww_cart_v1";

const loadSavedCart = () => {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};

    return Object.fromEntries(
      Object.entries(parsed)
        .filter(([id, qty]) => /^\d+$/.test(id) && Number.isInteger(Number(qty)) && Number(qty) > 0)
        .map(([id, qty]) => [id, Math.min(Number(qty), MAX_QTY_PER_PRODUCT)])
    );
  } catch {
    return {};
  }
};

/* ================= PROMO CONFIG (INR) ================= */
const FREE_SHIPPING_THRESHOLD = 999;
const STANDARD_SHIPPING_FEE = 79;

const PROMO_CODES = {
  SAVE15: { type: "percent", value: 15, min: 999 },
  SAVE25: { type: "percent", value: 25, min: 1999 },
  FLAT50: { type: "flat", value: 50, min: 499 },
  FREESHIP: { type: "shipping", value: STANDARD_SHIPPING_FEE },
  BLACKFRIDAY: { type: "percent", value: 50, fridayOnly: true },
};

const isFriday = () => new Date().getDay() === 5;

/* ================= HELPERS ================= */
const mergeProducts = (local, remote = []) => {
  const merged = new Map();
  [...local, ...remote].forEach((product) => {
    if (product?.id !== undefined && product?.id !== null) {
      merged.set(String(product.id), product);
    }
  });
  return [...merged.values()];
};

/* ================= CONTEXT PROVIDER ================= */
const ShopContextProvider = ({ children }) => {
  // ✅ SAFE DEFAULT (NEVER EMPTY / UNDEFINED)
  const [all_product, setAll_Product] = useState(all_product_local);
  const [cartItems, setCartItems] = useState(loadSavedCart);
  const [appliedCode, setAppliedCode] = useState("");

  /* ================= PERSIST CART ================= */
  useEffect(() => {
    try {
      const compact = {};
      Object.entries(cartItems || {}).forEach(([id, qty]) => {
        if (Number(qty) > 0) compact[id] = Number(qty);
      });
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage quota or restricted-mode errors
    }
  }, [cartItems]);

  /* ================= INITIAL CART ================= */
  const buildInitialCart = (products) => {
    const cart = {};
    products.forEach((p) => {
      cart[p.id] = 0;
    });
    return cart;
  };

  /* ================= FETCH PRODUCTS ================= */
  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_BACKEND_URL}/allproducts`)
      .then((res) => {
        if (!res.ok) throw new Error(`Catalog request failed (${res.status})`);
        return res.json();
      })
      .then((data) => {
        const merged = mergeProducts(all_product_local, Array.isArray(data) ? data : []);
        setAll_Product(merged);
        setCartItems((prev) => {
          const base = { ...buildInitialCart(merged), ...prev };
          const normalized = {};
          Object.entries(base).forEach(([id, qty]) => {
            const product = merged.find((item) => String(item.id) === String(id));
            const stock = Number(product?.stock);
            const safeStock = Number.isFinite(stock) && stock >= 0 ? stock : MAX_QTY_PER_PRODUCT;
            normalized[id] = Math.min(Number(qty) || 0, safeStock, MAX_QTY_PER_PRODUCT);
          });
          return normalized;
        });
      })
      .catch(() => {
        setAll_Product(all_product_local);
        setCartItems((prev) => ({ ...buildInitialCart(all_product_local), ...prev }));
      });
  }, []);

  /* ================= CART OPERATIONS ================= */

const addToCart = (id, qty = 1) => {
  const token = localStorage.getItem("auth-token");

  if (!token) {
    toast.error("Please login first");
    return false;
  }

  const quantity = Math.max(1, Math.floor(Number(qty) || 1));
  const product = all_product.find((item) => String(item.id) === String(id));
  const stock = Number(product?.stock);
  const safeStock = Number.isFinite(stock) && stock >= 0 ? stock : MAX_QTY_PER_PRODUCT;

  setCartItems((prev) => ({
    ...prev,
    [id]: Math.min((Number(prev[id]) || 0) + quantity, safeStock, MAX_QTY_PER_PRODUCT),
  }));
  trackEvent("product_added_to_cart", { product_id: id, quantity });
  return true;
};

  const incrementQuantity = (id) => {
    const product = all_product.find((item) => String(item.id) === String(id));
    const stock = Number(product?.stock);
    const safeStock = Number.isFinite(stock) && stock >= 0 ? stock : MAX_QTY_PER_PRODUCT;
    setCartItems((prev) => ({
      ...prev,
      [id]: Math.min((Number(prev[id]) || 0) + 1, safeStock, MAX_QTY_PER_PRODUCT),
    }));
  };

  const decrementQuantity = (id) => {
    setCartItems((prev) => ({
      ...prev,
      [id]: Math.max((prev[id] || 1) - 1, 1),
    }));
  };

  const removeFromCart = (id) => {
    setCartItems((prev) => ({
      ...prev,
      [id]: 0,
    }));
  };

  // ✅ BULLETPROOF CLEAR CART
  const clearCart = () => {
    const source = Array.isArray(all_product) && all_product.length
      ? all_product
      : all_product_local;

    setCartItems(buildInitialCart(source));
  };

  /* ================= TOTAL CART AMOUNT ================= */
  const getTotalCartAmount = () => {
    let total = 0;

    for (const id in cartItems) {
      if (cartItems[id] > 0) {
        const product = all_product.find(
          (p) => String(p.id) === String(id)
        );
        if (product) {
          total += product.new_price * cartItems[id];
        }
      }
    }

    return total;
  };

  /* ================= ORDER SUMMARY ================= */
  const getOrderSummary = () => {
    const subtotal = Number(getTotalCartAmount()) || 0;
    let discount = 0;
    let shipping =
      subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
        ? 0
        : STANDARD_SHIPPING_FEE;

    if (appliedCode && PROMO_CODES[appliedCode]) {
      const promo = PROMO_CODES[appliedCode];

      if (promo.fridayOnly && !isFriday()) {
        return { subtotal, discount: 0, shipping, total: subtotal + shipping };
      }

      if (promo.min && subtotal < promo.min) {
        return { subtotal, discount: 0, shipping, total: subtotal + shipping };
      }

      if (promo.type === "percent") {
        discount = Math.round((subtotal * promo.value) / 100);
      }

      if (promo.type === "flat") {
        discount = promo.value;
      }

      if (promo.type === "shipping") {
        shipping = 0;
      }
    }

    const total = Math.max(0, Math.round(subtotal - discount + shipping));

    return { subtotal, discount, shipping, total, appliedCode };
  };

  /* ================= TOTAL ITEM COUNT ================= */
  const getTotalCartItems = () => {
    let count = 0;
    for (const id in cartItems) {
      if (cartItems[id] > 0) count += cartItems[id];
    }
    return count;
  };

  /* ================= CONTEXT VALUE ================= */
  const contextValue = {
    all_product,
    cartItems,
    addToCart,
    incrementQuantity,
    decrementQuantity,
    removeFromCart,
    clearCart,
    getTotalCartAmount,
    getOrderSummary,
    getTotalCartItems,
    appliedCode,
    setAppliedCode,
    promoRules: PROMO_CODES,
  };

  return (
    <ShopContext.Provider value={contextValue}>
      {children}
    </ShopContext.Provider>
  );
};

export default ShopContextProvider;
