const express = require("express");
const router = express.Router();
const businessEnquiryController = require("../controllers/businessEnquiryController");
const { requireAdmin } = require("../middleware/authMiddleware");

router.post("/", businessEnquiryController.createEnquiry);
router.get("/", requireAdmin, businessEnquiryController.listEnquiries);
router.put("/:id/status", requireAdmin, businessEnquiryController.updateEnquiryStatus);

module.exports = router;
