const multer = require("multer");
const env = require("../config/env");

const errorHandler = (err, req, res, _next) => {
  if (err instanceof multer.MulterError) {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    return res.status(status).json({
      success: false,
      message:
        err.code === "LIMIT_FILE_SIZE"
          ? "Uploaded file is too large (max 5MB)."
          : "File upload error.",
    });
  }

  const status = Number(err.status || err.statusCode) || 500;
  console.error("❌ Global Error Handler caught:", status, err.message);

  const message =
    status >= 500 && env.IS_PRODUCTION
      ? "Internal Server Error"
      : err.message || "Internal Server Error";

  res.status(status).json({
    success: false,
    message,
  });
};

module.exports = errorHandler;
