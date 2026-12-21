import React, { useContext, useState, useEffect, memo } from 'react';
import './Item.css';
import { Link } from 'react-router-dom';
import { createProductSlug } from '../../utils/slugify';
import { formatPrice } from '../../utils/formatPrice';
import { WishlistContext } from '../../Context/WishlistContext';
import { FaHeart, FaRegHeart, FaEye } from 'react-icons/fa';
import QuickViewModal from '../QuickView/QuickViewModal';
import fallbackProductImg from '../Assets/10.webp';

const Item = (props) => {
  const productUrl = createProductSlug(props.name, props.id);
  const { toggleWishlist, isInWishlist } = useContext(WishlistContext);
  const [quickViewOpen, setQuickViewOpen] = useState(false);
  const [quickViewIntent, setQuickViewIntent] = useState('cart');
  const [isLoaded, setIsLoaded] = useState(false);
  const [imgSrc, setImgSrc] = useState(props.image || fallbackProductImg);

  useEffect(() => {
    setImgSrc(props.image || fallbackProductImg);
  }, [props.image]);

  const isOutOfStock =
    props.available === false ||
    (typeof props.stock === 'number' && props.stock <= 0);

  const productData = {
    id: props.id,
    name: props.name,
    image: imgSrc,
    new_price: props.new_price,
    old_price: props.old_price,
    category: props.category || '',
    available: props.available,
    stock: props.stock,
    description: props.description || `High-quality ${props.name} from Wink & Wear.`,
  };

  const isWishlisted = isInWishlist(props.id);

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(productData);
  };

  const handleQuickViewClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setQuickViewIntent('cart');
    setQuickViewOpen(true);
  };

  const handleBuyNowClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isOutOfStock) return;
    // Never invent an arbitrary size: open variant selection first
    setQuickViewIntent('buy');
    setQuickViewOpen(true);
  };

  return (
    <>
      <article className="item" data-product-id={props.id}>
        <div className="item-img-container">
          <img
            src={imgSrc}
            alt={props.name || "Wink & Wear Fashion Item"}
            loading={props.priority ? "eager" : "lazy"}
            fetchPriority={props.priority ? "high" : "auto"}
            decoding="async"
            onLoad={() => setIsLoaded(true)}
            onError={() => {
              if (imgSrc !== fallbackProductImg) {
                setImgSrc(fallbackProductImg);
              }
              setIsLoaded(true);
            }}
            className={`item-product-img ${isLoaded ? "loaded" : "loading"}`}
          />

          {/* Wishlist Heart Icon Button */}
          <button
            type="button"
            className={`item-wishlist-btn ${isWishlisted ? 'active' : ''}`}
            onClick={handleWishlistClick}
            aria-label={isWishlisted ? `Remove ${props.name} from wishlist` : `Add ${props.name} to wishlist`}
            aria-pressed={isWishlisted}
          >
            {isWishlisted ? <FaHeart color="#e63946" aria-hidden="true" /> : <FaRegHeart color="#fff" aria-hidden="true" />}
          </button>

          {/* Desktop Hover / Focus Actions (zero layout shift) */}
          <div className="item-hover-actions" aria-label={`Quick actions for ${props.name}`}>
            <Link
              to={productUrl}
              className="item-hover-btn item-hover-view"
              tabIndex={-1}
              aria-hidden="true"
            >
              View Product
            </Link>
            <button
              type="button"
              className="item-hover-btn item-hover-qv"
              onClick={handleQuickViewClick}
              aria-label={`Quick view ${props.name}`}
            >
              <FaEye aria-hidden="true" /> Quick View
            </button>
            <button
              type="button"
              className="item-hover-btn item-hover-buy"
              onClick={handleBuyNowClick}
              disabled={isOutOfStock}
              aria-label={isOutOfStock ? `${props.name} is out of stock` : `Buy ${props.name} now`}
            >
              {isOutOfStock ? 'Out of Stock' : 'Buy Now'}
            </button>
          </div>
        </div>

        {/* Single accessible stretched link covers card background, photo, title, and price */}
        <p className="item-title" title={props.name}>
          <Link to={productUrl} className="item-card-link">
            {props.name}
          </Link>
        </p>

        <div className="item-prices">
          <div className="item-price-new">
            {formatPrice(props.new_price)}
          </div>
          {props.old_price && Number(props.old_price) > Number(props.new_price) && (
            <div className="item-price-old">
              {formatPrice(props.old_price)}
            </div>
          )}
        </div>

        {/* Mobile always-visible compact action row */}
        <div className="item-mobile-actions">
          <Link to={productUrl} className="item-mobile-btn item-mobile-view">
            View
          </Link>
          <button
            type="button"
            className="item-mobile-btn item-mobile-buy"
            onClick={handleBuyNowClick}
            disabled={isOutOfStock}
            aria-label={isOutOfStock ? `${props.name} is out of stock` : `Buy ${props.name} now`}
          >
            {isOutOfStock ? 'Sold Out' : 'Buy Now'}
          </button>
        </div>
      </article>

      {quickViewOpen && (
        <QuickViewModal
          product={productData}
          intent={quickViewIntent}
          onClose={() => setQuickViewOpen(false)}
        />
      )}
    </>
  );
};

// Memoize Item component to prevent unnecessary React DOM re-renders during parent scrolling
export default memo(Item, (prevProps, nextProps) => {
  return (
    prevProps.id === nextProps.id &&
    prevProps.name === nextProps.name &&
    prevProps.image === nextProps.image &&
    prevProps.new_price === nextProps.new_price &&
    prevProps.old_price === nextProps.old_price &&
    prevProps.category === nextProps.category &&
    prevProps.available === nextProps.available &&
    prevProps.stock === nextProps.stock &&
    prevProps.priority === nextProps.priority
  );
});
