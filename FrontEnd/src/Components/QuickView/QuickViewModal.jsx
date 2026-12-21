import React, { useState, useContext, useEffect } from "react";
import { createPortal } from "react-dom";
import "./QuickViewModal.css";
import { ShopContext } from "../../Context/ShopContext";
import { WishlistContext } from "../../Context/WishlistContext";
import { formatPrice } from "../../utils/formatPrice";
import { Link, useNavigate } from "react-router-dom";
import { createProductSlug } from "../../utils/slugify";
import { FaHeart, FaRegHeart, FaTimes } from "react-icons/fa";

const sizes = ["S", "M", "L", "XL", "XXL"];

const QuickViewModal = ({ product, intent = "cart", onClose }) => {
  const { addToCart } = useContext(ShopContext);
  const { toggleWishlist, isInWishlist } = useContext(WishlistContext);
  const navigate = useNavigate();

  const [selectedSize, setSelectedSize] = useState("");
  const [added, setAdded] = useState(false);
  const [sizeError, setSizeError] = useState("");

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    window.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow || "";
    };
  }, [onClose]);

  if (!product) return null;

  const productUrl = createProductSlug(product.name, product.id);
  const isWishlisted = isInWishlist(product.id);
  const isBuyNowIntent = intent === "buy";
  const isOutOfStock =
    product.available === false ||
    (typeof product.stock === "number" && product.stock <= 0);

  const handlePrimaryAction = () => {
    if (isOutOfStock) {
      setSizeError("This item is currently out of stock.");
      return;
    }
    if (!selectedSize) {
      setSizeError(
        isBuyNowIntent
          ? "Please select a size to continue to checkout."
          : "Please select a size before adding to cart."
      );
      return;
    }
    setSizeError("");
    const ok = addToCart(product.id, 1);
    if (!ok) {
      onClose();
      navigate("/login", {
        state: { from: isBuyNowIntent ? productUrl : productUrl },
      });
      return;
    }
    if (isBuyNowIntent) {
      onClose();
      navigate("/place-order");
      return;
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return createPortal(
    <div
      className="quickview-overlay"
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={isBuyNowIntent ? `Select size to buy ${product.name}` : `Quick view ${product.name}`}
    >
      <div className="quickview-modal" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="quickview-close" onClick={onClose} aria-label="Close modal">
          <FaTimes aria-hidden="true" />
        </button>

        <div className="quickview-grid">
          {/* Image */}
          <div className="quickview-img-box">
            <img src={product.image} alt={product.name} />
          </div>

          {/* Details */}
          <div className="quickview-details">
            <span className="quickview-badge">
              {product.category ? product.category.toUpperCase() : "COLLECTION"}
            </span>

            <h2>{product.name}</h2>

            <div className="quickview-prices">
              <span className="quickview-new">{formatPrice(product.new_price)}</span>
              {product.old_price && Number(product.old_price) > Number(product.new_price) && (
                <span className="quickview-old">{formatPrice(product.old_price)}</span>
              )}
            </div>

            <p className="quickview-desc">{product.description}</p>

            {/* Size Selector */}
            <div className="quickview-size-section">
              <label>
                {isBuyNowIntent ? "Select Size to Buy Now:" : "Select Size:"}
              </label>
              <div className="quickview-sizes">
                {sizes.map((sz) => (
                  <button
                    type="button"
                    key={sz}
                    className={`size-btn ${selectedSize === sz ? "active" : ""}`}
                    onClick={() => {
                      setSelectedSize(sz);
                      setSizeError("");
                    }}
                    aria-pressed={selectedSize === sz}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              {sizeError && (
                <p role="alert" style={{ color: "#e63946", fontSize: "0.85rem", marginTop: "6px" }}>
                  {sizeError}
                </p>
              )}
            </div>

            {/* Actions */}
            <div className="quickview-actions">
              <button
                type="button"
                className="qv-cart-btn"
                onClick={handlePrimaryAction}
                disabled={isOutOfStock}
              >
                {isOutOfStock
                  ? "Out of Stock"
                  : isBuyNowIntent
                  ? "Buy Now"
                  : added
                  ? "✓ Added to Cart"
                  : "Add to Cart"}
              </button>

              <button
                type="button"
                className={`qv-wishlist-btn ${isWishlisted ? "active" : ""}`}
                onClick={() => toggleWishlist(product)}
                aria-label={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
              >
                {isWishlisted ? <FaHeart color="#e63946" aria-hidden="true" /> : <FaRegHeart aria-hidden="true" />}
              </button>
            </div>

            <div className="quickview-footer">
              <Link to={productUrl} onClick={onClose} className="qv-full-details">
                View Full Product Details →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default QuickViewModal;
