import React from "react";
import Item from "../Item/Item";
import "./RecentlyViewed.css";

const RecentlyViewed = ({ items = [], title = "Recently Viewed" }) => {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section className="recently-viewed-section" aria-labelledby="recently-viewed-heading">
      <div className="recently-viewed-header">
        <h2 id="recently-viewed-heading">{title}</h2>
      </div>
      <div className="recently-viewed-grid">
        {items.slice(0, 4).map((item) => (
          <Item key={item.id} {...item} />
        ))}
      </div>
    </section>
  );
};

export default RecentlyViewed;
