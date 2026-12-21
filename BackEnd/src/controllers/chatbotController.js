const chatbotService = require("../services/chatbotService");

const chat = async (req, res) => {
  try {
    const { message } = req.body || {};
    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ success: false, message: "Message is required" });
    }
    if (message.length > 1000) {
      return res.status(400).json({ success: false, message: "Message is too long (max 1000 characters)" });
    }

    const response = await chatbotService(message);
    res.json({ success: true, response });
  } catch (error) {
    console.error("Chatbot Error:", error.message);
    res.status(500).json({ success: false, message: "Something went wrong" });
  }
};

module.exports = { chat };
