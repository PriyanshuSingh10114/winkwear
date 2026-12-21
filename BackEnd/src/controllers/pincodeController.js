const pincodeService = require("../services/pincodeService");

// Indian PIN codes are exactly 6 numeric digits and cannot start with 0.
const INDIAN_PINCODE_REGEX = /^[1-9]\d{5}$/;

const getPincode = async (req, res, next) => {
  try {
    const raw = String(req.params.pincode || "").trim();

    if (!INDIAN_PINCODE_REGEX.test(raw)) {
      return res.status(400).json({
        success: false,
        status: "invalid_format",
        message: "Please enter a valid 6-digit Indian PIN code (cannot start with 0).",
      });
    }

    const data = await pincodeService.getPincodeDetails(raw);

    if (data.status === "provider_unavailable") {
      return res.status(503).json({
        success: false,
        status: "provider_unavailable",
        message:
          "Postal verification service is temporarily unavailable. Please try again later.",
      });
    }

    if (data.status === "not_found") {
      return res.status(404).json({
        success: false,
        status: "not_found",
        message: "This PIN code was not found in the Indian postal directory.",
      });
    }

    return res.json({
      success: true,
      status: "postal_found",
      postalVerified: true,
      pincode: raw,
      city: data.city,
      state: data.state,
      country: data.country,
      area: data.area,
      // No external shipping carrier API is currently integrated.
      // Never fabricate delivery availability or estimated dates.
      shippingServiceable: null,
      serviceabilityStatus: "unconfirmed",
      message: `Postal location verified: ${data.city}, ${data.state}. Shipping availability cannot currently be confirmed automatically.`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPincode };
