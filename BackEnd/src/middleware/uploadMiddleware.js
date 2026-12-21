const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");

const UPLOAD_DIR = path.join(process.cwd(), "uploads", "images");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TO_EXT = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

const storage = multer.diskStorage({
  destination: (_, __, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_, file, cb) => {
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype];
    if (!ext) {
      const err = new Error("Unsupported image format. Allowed: JPG, PNG, WebP, GIF.");
      err.status = 400;
      return cb(err);
    }
    const safePrefix = file.fieldname === "avatar" ? "avatar" : "upload";
    cb(null, `${safePrefix}_${crypto.randomUUID()}${ext}`);
  },
});

const fileFilter = (_, file, cb) => {
  if (ALLOWED_MIME_TO_EXT[file.mimetype]) {
    return cb(null, true);
  }
  const err = new Error("Only JPG, PNG, WebP, and GIF images are allowed.");
  err.status = 400;
  return cb(err, false);
};

const uploadMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
});

module.exports = uploadMiddleware;
