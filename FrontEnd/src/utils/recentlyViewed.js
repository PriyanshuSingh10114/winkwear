/**
 * Persistent Recently Viewed Products helper (localStorage).
 */

const STORAGE_KEY = "ww_recently_viewed";
const MAX_ITEMS = 8;

export const getRecentlyViewed = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const recordRecentlyViewed = (product) => {
  if (!product || !product.id || !product.name) return;
  try {
    const existing = getRecentlyViewed().filter(
      (item) => String(item.id) !== String(product.id)
    );
    const entry = {
      id: product.id,
      name: product.name,
      image: product.image || product.images || "",
      new_price: product.new_price,
      old_price: product.old_price,
      category: product.category || "",
    };
    const updated = [entry, ...existing].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota or private-mode errors
  }
};
