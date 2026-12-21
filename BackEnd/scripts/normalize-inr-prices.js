/**
 * Non-destructive INR Pricing Normalization Utility & Migration Script
 *
 * Defaults to --dry-run (reads & prints planned changes without writing to MongoDB).
 * Only writes to MongoDB when explicitly invoked with --apply.
 *
 * Usage:
 *   node scripts/normalize-inr-prices.js --dry-run
 *   node scripts/normalize-inr-prices.js --apply
 */

const fs = require("fs");
const path = require("path");

const INR_RANGES = {
  tshirt: [299, 999],
  top: [399, 1099],
  polo: [499, 1099],
  shorts: [399, 999],
  shirt: [499, 1299],
  blouse: [499, 1299],
  jeans: [799, 1699],
  trouser: [699, 1499],
  skirt: [599, 1399],
  "co-ord": [699, 1599],
  hoodie: [799, 1599],
  sweatshirt: [699, 1399],
  sweater: [699, 1499],
  kurti: [599, 1699],
  jacket: [1299, 2999],
  blazer: [1499, 2999],
  dress: [699, 1999],
  gown: [1299, 2499],
  accessory: [149, 799],
  footwear: [699, 2499],
};

function roundToRetailPrice(val) {
  const rounded = Math.max(149, Math.round(val / 50) * 50 - 1);
  return rounded;
}

function normalizePriceForType(type, newPrice, oldPrice) {
  const key = String(type || "").toLowerCase().trim();
  const [min, max] = INR_RANGES[key] || [299, 2499];
  let nextNew = Number(newPrice) || min;

  // Legacy USD-scale records (e.g. 16..120) scaled into target INR range
  if (nextNew < 149) {
    nextNew = roundToRetailPrice(nextNew * 22);
  }
  nextNew = Math.min(Math.max(nextNew, min), max);
  nextNew = roundToRetailPrice(nextNew);
  if (nextNew < min) nextNew = min;
  if (nextNew > max) nextNew = max;

  let nextOld = Number(oldPrice) || 0;
  if (nextOld > 0) {
    if (nextOld < 149) nextOld = roundToRetailPrice(nextOld * 22);
    if (nextOld < nextNew) {
      nextOld = roundToRetailPrice(nextNew * 1.35);
    }
    const maxOld = roundToRetailPrice(max * 1.45);
    if (nextOld > maxOld) nextOld = maxOld;
    if (nextOld < nextNew) nextOld = nextNew;
  }

  return { new_price: nextNew, old_price: nextOld > 0 ? nextOld : undefined };
}

function normalizeSeedFile() {
  const seedPath = path.join(__dirname, "..", "data", "products.seed.json");
  const products = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  let changed = 0;

  const updated = products.map((p) => {
    const res = normalizePriceForType(p.type, p.new_price, p.old_price);
    if (res.new_price !== p.new_price || (res.old_price && res.old_price !== p.old_price)) {
      changed++;
      return {
        ...p,
        new_price: res.new_price,
        ...(res.old_price ? { old_price: res.old_price } : {}),
      };
    }
    return p;
  });

  if (process.argv.includes("--update-seed")) {
    fs.writeFileSync(seedPath, JSON.stringify(updated, null, 2) + "\n");
    console.log(`Updated ${changed}/${products.length} items in products.seed.json`);
  } else {
    console.log(`[SEED DRY-RUN] Would update ${changed}/${products.length} items in products.seed.json`);
  }
}

async function runMongoMigration(apply) {
  require("dotenv").config({ path: path.join(__dirname, "..", ".env") });
  const mongoose = require("mongoose");
  const Product = require("../src/models/Product");

  if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI not set; skipping database check.");
    return;
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const products = await Product.find({}).lean();
  let planned = 0;

  for (const p of products) {
    const res = normalizePriceForType(p.type, p.new_price, p.old_price);
    if (res.new_price !== p.new_price || (res.old_price && res.old_price !== p.old_price)) {
      planned++;
      console.log(`  #${p.id} (${p.type || "unknown"}): ${p.new_price} -> ${res.new_price}`);
      if (apply) {
        await Product.updateOne(
          { _id: p._id },
          { $set: { new_price: res.new_price, ...(res.old_price ? { old_price: res.old_price } : {}) } }
        );
      }
    }
  }

  console.log(`${apply ? "APPLIED" : "DRY-RUN"}: ${planned}/${products.length} database products.`);
  await mongoose.disconnect();
}

if (require.main === module) {
  if (process.argv.includes("--seed") || process.argv.includes("--update-seed")) {
    normalizeSeedFile();
  } else {
    runMongoMigration(process.argv.includes("--apply")).catch((err) => {
      console.error(err);
      process.exit(1);
    });
  }
}

module.exports = { INR_RANGES, normalizePriceForType };
