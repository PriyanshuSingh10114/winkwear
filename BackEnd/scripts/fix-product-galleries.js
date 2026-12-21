/**
 * Non-destructive MongoDB Product Gallery Cleanup Script
 *
 * Strips unrelated foreign garment URLs from `product.gallery[]`, keeping only
 * the product's own primary image (`[primary]`) until verified multi-angle
 * photos are supplied.
 *
 * Defaults to --dry-run (safe read-only). Only writes when passed --apply.
 *
 * Usage:
 *   node scripts/fix-product-galleries.js --dry-run
 *   node scripts/fix-product-galleries.js --apply
 */

const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
const mongoose = require("mongoose");
const Product = require("../src/models/Product");

async function main() {
  const apply = process.argv.includes("--apply");
  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is not set.");
    process.exit(1);
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const products = await Product.find({}).select("_id id name image images gallery").lean();

  let affected = 0;
  for (const p of products) {
    const primary = p.image || p.images;
    if (!primary || !Array.isArray(p.gallery)) continue;

    const hasForeign = p.gallery.some((u) => u !== primary);
    if (hasForeign || p.gallery.length !== 1) {
      affected++;
      if (affected <= 5) {
        console.log(`  #${p.id} ${p.name}: gallery ${p.gallery.length} -> 1 ([primary])`);
      }
      if (apply) {
        await Product.updateOne({ _id: p._id }, { $set: { gallery: [primary] } });
      }
    }
  }

  console.log(`${apply ? "APPLIED" : "DRY-RUN"}: ${affected}/${products.length} products cleaned.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
