const { GoogleGenerativeAI } = require("@google/generative-ai");
const Product = require("../models/Product");
const env = require("../config/env");

/* ================= CACHE (bounded LRU-style Map) ================= */
const responseCache = new Map();
const CACHE_TTL = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 200;

/* ================= GEMINI LAZY INIT ================= */
let cachedModel = null;

const getGeminiModel = () => {
  if (!env.GOOGLE_GEMINI_API) return null;
  if (!cachedModel) {
    const genAI = new GoogleGenerativeAI(env.GOOGLE_GEMINI_API);
    cachedModel = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  }
  return cachedModel;
};

/* ===================== SYSTEM PROMPT ===================== */
const SYSTEM_PROMPT = `
You are Winkie, the official AI shopping assistant for Wink & Wear.

About Wink & Wear:
- Online fashion & apparel store for Men, Women & Kids
- 7-day return & exchange policy (unused items with tags intact)
- Support: support@winkandwear.com

Behavior Rules:
- Professional, friendly, and confident tone
- Clear, concise replies (max 4–5 lines)
- Never invent products, prices, or policies
- Use only provided product information
- Do not mention internal systems or reasoning
- Speak as a brand representative, not a chatbot

Greeting Rule:
If the user says “hi”, “hello”, or seems unsure, reply with:
"Hello! I’m Winkie, your personal shopping assistant at Wink & Wear 👋
I can help you explore collections, find items by budget, understand our return policy, or connect you with support.
Tell me what you’re looking for, and I’ll take care of the rest."

Product Format:
• Product Name
  Price: $XX (approx. INR shown on product page)
  Category: Men / Women / Kids`;

/* ================= FAST PATH (NO GEMINI) ================= */
const fastPathReply = (message) => {
  const msg = message.toLowerCase().trim();

  if (["hi", "hello", "hey"].includes(msg)) {
    return "Hey 👋 I’m Winkie from Wink & Wear. Tell me what you’re looking for, and I’ll help you find it.";
  }

  if (msg.includes("return") || msg.includes("refund") || msg.includes("exchange")) {
    return "Wink & Wear accepts returns within 7 days of delivery for unused items with original tags intact. Refunds process in 5–7 business days after inspection. Reach us at support@winkandwear.com.";
  }

  if (msg.includes("about")) {
    return "Wink & Wear is an online fashion store offering curated clothing for men, women, and kids.";
  }

  if (msg.includes("contact") || msg.includes("support")) {
    return "You can reach our support team anytime at support@winkandwear.com (Mon–Sat, 10 AM – 6 PM).";
  }

  return null;
};

const getCacheKey = (message) => message.toLowerCase().trim();

const setCacheEntry = (key, value) => {
  if (responseCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = responseCache.keys().next().value;
    responseCache.delete(oldestKey);
  }
  responseCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL });
};

const getCacheEntry = (key) => {
  const entry = responseCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    responseCache.delete(key);
    return null;
  }
  return entry.value;
};

const detectFilters = (message) => {
  const filters = { available: { $ne: false } };
  const priceMatch = message.match(/\b(\d{1,5})\b/);

  if (/\bwomen\b/i.test(message)) filters.category = "women";
  else if (/\bmen\b/i.test(message)) filters.category = "men";
  else if (/\bkids?\b/i.test(message)) filters.category = "kid";

  if (priceMatch) {
    const maxPrice = Number(priceMatch[1]);
    if (Number.isFinite(maxPrice) && maxPrice > 0) {
      filters.new_price = { $lte: maxPrice };
    }
  }

  return filters;
};

const formatProducts = (products) => {
  if (!products.length) return "No matching products found.";
  return products
    .map((p) => `• ${p.name}\n  Price: $${p.new_price}\n  Category: ${p.category}`)
    .join("\n\n");
};

const streamGeminiResponse = async (model, prompt, onChunk) => {
  const result = await model.generateContentStream(prompt);
  let fullText = "";

  for await (const chunk of result.stream) {
    const text = chunk.text();
    if (text) {
      fullText += text;
      if (onChunk) onChunk(text);
    }
  }

  return fullText;
};

const chatbotService = async (userMessage, onChunk = null) => {
  const cleanMessage = String(userMessage || "").trim().slice(0, 1000);
  if (!cleanMessage) {
    return "Please enter a message so I can help you.";
  }

  const fastReply = fastPathReply(cleanMessage);
  if (fastReply) return fastReply;

  const cacheKey = getCacheKey(cleanMessage);
  const cached = getCacheEntry(cacheKey);
  if (cached) return cached;

  const model = getGeminiModel();
  if (!model) {
    return "I’m currently offline for maintenance. You can still browse Men, Women, and Kids collections or email support@winkandwear.com.";
  }

  let productContext = "";
  const filters = detectFilters(cleanMessage);
  if (Object.keys(filters).length > 1) {
    const products = await Product.find(filters)
      .select("name new_price category")
      .limit(5)
      .lean();
    productContext = `Available products:\n${formatProducts(products)}`;
  }

  const finalPrompt = `${SYSTEM_PROMPT}\n\nUser message:\n"${cleanMessage}"\n\n${productContext}\n\nRespond as Winkie.`;

  try {
    const finalResponse = await streamGeminiResponse(model, finalPrompt, onChunk);
    setCacheEntry(cacheKey, finalResponse);
    return finalResponse;
  } catch (error) {
    console.error("[CHATBOT] Gemini request error:", error.message);
    return "⚠️ I’m a bit busy right now. You can still browse products by category, view our 7-day return & exchange policy, or reach us at support@winkandwear.com.";
  }
};

module.exports = chatbotService;
