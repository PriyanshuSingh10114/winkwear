const express = require("express");
const router = express.Router();
const productController = require("../controllers/productController");
const { requireAdmin } = require("../middleware/authMiddleware");
const uploadMiddleware = require("../middleware/uploadMiddleware");

router.post("/addproduct", requireAdmin, productController.addProduct);
router.post("/removeproduct", requireAdmin, productController.removeProduct);
router.post(
  "/api/products/upload",
  requireAdmin,
  uploadMiddleware.single("product"),
  productController.uploadProductImage
);
router.get("/allproducts", productController.getAllProducts);
router.get("/newcollection", productController.getNewCollection);
router.get("/popularinwomen", productController.getPopularInWomen);

module.exports = router;
