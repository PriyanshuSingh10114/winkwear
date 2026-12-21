/**
 * Centralized SEO Configuration for Wink & Wear
 * Domain: https://winkandwear.com
 */

export const SITE_URL = (import.meta.env.VITE_SITE_URL || "https://winkandwear.com").replace(/\/+$/, "");

export const DEFAULT_SEO = {
  title: "Wink & Wear | Online Fashion Store for Men, Women & Kids",
  description: "Shop trendy, high-quality fashion clothing for men, women, and kids at Wink & Wear. Experience fast delivery across India and personalized AI styling with Winkie.",
  keywords: "online fashion store, fashion clothing, men's clothing, women's clothing, kids clothing, trendy apparel India, Wink & Wear",
  siteName: "Wink & Wear",
  ogImage: `${SITE_URL}/new_logo2.png`,
  twitterCard: "summary_large_image",
};

export const PAGE_SEO = {
  home: {
    title: "Wink & Wear | Online Fashion Store for Men, Women & Kids",
    description: "Discover premium, comfortable and stylish fashion outfits for men, women, and kids at Wink & Wear. Fast delivery across India with 24/7 AI shopping assistance.",
    canonical: "/",
  },
  mens: {
    title: "Men's Clothing & Fashion | T-Shirts, Shirts & Jackets | Wink & Wear",
    description: "Explore the latest collection of men's clothing at Wink & Wear. Shop stylish t-shirts, casual shirts, jackets, denim and activewear with great offers.",
    canonical: "/mens",
  },
  womens: {
    title: "Women's Clothing & Fashion | Trendy Dresses, Tops & Wear | Wink & Wear",
    description: "Shop women's fashion clothing online at Wink & Wear. Discover trendy tops, stylish dresses, chic activewear and comfortable everyday apparel.",
    canonical: "/womens",
  },
  kids: {
    title: "Kids' Clothing & Fashion | Comfortable & Cute Styles | Wink & Wear",
    description: "Buy soft, comfortable, and durable clothing for kids at Wink & Wear. Explore colorful t-shirts, adorable dresses, and play-ready outfits.",
    canonical: "/kids",
  },
  about: {
    title: "About Us | Wink & Wear – Next-Gen AI-Powered E-Commerce",
    description: "Learn about Wink & Wear's mission, modern technology architecture, and Winkie — our Google Gemini powered AI shopping assistant.",
    canonical: "/about",
  },
  contact: {
    title: "Contact & Customer Support | Wink & Wear",
    description: "Have questions about your order or styling? Get in touch with the Wink & Wear customer support team.",
    canonical: "/contact",
  },
  products: {
    title: "All Clothing & Fashion Collections | Wink & Wear",
    description: "Explore the complete fashion catalog at Wink & Wear. Shop curated clothing for men, women, and kids including t-shirts, shirts, dresses, jackets, and accessories.",
    canonical: "/products",
  },
  privacyPolicy: {
    title: "Privacy Policy | Wink & Wear",
    description: "Read the privacy policy of Wink & Wear to understand how we collect, protect, and handle your data.",
    canonical: "/privacy-policy",
  },
  returnExchange: {
    title: "Return & Exchange Policy | Wink & Wear",
    description: "Learn about hassle-free returns, exchanges, and refund policies at Wink & Wear.",
    canonical: "/return-exchange",
  },
  businessEnquiries: {
    title: "Bulk Orders & Business Partnerships | Wink & Wear",
    description: "Submit wholesale, bulk purchasing, corporate gifting, or partnership enquiries directly to Wink & Wear.",
    canonical: "/business-enquiries",
  },
};

/**
 * Helper to generate subcategory SEO metadata
 */
export const getSubcategorySEO = (category, subcategory) => {
  const genderMap = {
    men: { name: "Men's", path: "/mens" },
    women: { name: "Women's", path: "/womens" },
    kid: { name: "Kids'", path: "/kids" },
    kids: { name: "Kids'", path: "/kids" },
  };

  const gender = genderMap[category] || { name: "Fashion", path: "/products" };
  const subFormatted = subcategory
    .split("-")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");

  return {
    title: `${gender.name} ${subFormatted} | Wink & Wear`,
    description: `Shop the latest ${gender.name.toLowerCase()} ${subFormatted.toLowerCase()} at Wink & Wear. Premium quality, comfortable fit, and fast delivery across India.`,
    canonical: `${gender.path}/${subcategory}`,
    h1: `${gender.name} ${subFormatted}`,
    intro: `Browse our handpicked collection of ${gender.name.toLowerCase()} ${subFormatted.toLowerCase()} crafted for superior comfort, durability, and contemporary style.`,
  };
};
