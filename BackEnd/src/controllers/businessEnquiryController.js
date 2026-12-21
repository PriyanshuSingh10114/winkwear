const businessEnquiryService = require("../services/businessEnquiryService");

const createEnquiry = async (req, res, next) => {
  try {
    const result = await businessEnquiryService.createEnquiry(req.body);
    res.status(201).json({
      success: true,
      message: "Your business enquiry has been received. Our team will review and respond.",
      ...result,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
};

const listEnquiries = async (req, res, next) => {
  try {
    const enquiries = await businessEnquiryService.listEnquiries(req.query);
    res.json({ success: true, enquiries });
  } catch (error) {
    next(error);
  }
};

const updateEnquiryStatus = async (req, res, next) => {
  try {
    const updated = await businessEnquiryService.updateEnquiryStatus(
      req.params.id,
      req.body?.status
    );
    res.json({ success: true, enquiry: updated });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
};

module.exports = {
  createEnquiry,
  listEnquiries,
  updateEnquiryStatus,
};
