import React, { useContext } from 'react';
import './RelatedProducts.css';
import { ShopContext } from '../../Context/ShopContext';
import Item from '../Item/Item';

const RelatedProducts = ({ category, currentProductId }) => {
  const { all_product } = useContext(ShopContext);

  const normCat = (cat = '') => {
    const c = String(cat).toLowerCase().trim();
    if (c === 'mens') return 'men';
    if (c === 'womens') return 'women';
    if (c === 'kids') return 'kid';
    return c;
  };

  const targetCat = normCat(category);
  const filteredProducts = (Array.isArray(all_product) ? all_product : [])
    .filter(
      (item) =>
        item &&
        item.id !== currentProductId &&
        targetCat &&
        normCat(item.category) === targetCat
    )
    .slice(0, 4);

  if (filteredProducts.length === 0) return null;

  return (
    <section className="relatedproducts" aria-labelledby="related-products-heading">
      <h2 id="related-products-heading">Related Products</h2>
      <hr />
      <div className="relatedproducts-items">
        {filteredProducts.map((item) => (
          <Item
            key={item.id}
            id={item.id}
            name={item.name}
            category={item.category}
            image={item.images || item.image}
            new_price={item.new_price}
            old_price={item.old_price}
          />
        ))}
      </div>
    </section>
  );
};

export default RelatedProducts;
