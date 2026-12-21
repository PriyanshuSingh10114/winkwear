const userService = require("../services/userService");

const signup = async (req, res, next) => {
  try {
    const result = await userService.signup(req.body);
    if (!result) {
      return res.status(400).json({ success: false, message: "Email already registered or invalid input" });
    }
    res.json({ success: true, ...result });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const result = await userService.login(req.body.email, req.body.password);
    if (!result) {
      return res.status(401).json({ success: false, message: "Invalid credentials" });
    }
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};

const googleAuth = async (req, res) => {
  try {
    const result = await userService.googleAuth(req.body.credential);
    res.json({ success: true, ...result });
  } catch (error) {
    console.error("Google Login Error:", error.message);
    res.status(401).json({ success: false, message: "Google authentication failed" });
  }
};

const getUserProfile = async (req, res, next) => {
  try {
    const user = await userService.getUserProfile(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

const updateUserProfile = async (req, res, next) => {
  try {
    const user = await userService.updateUserProfile(req.user.id, req.body);
    res.json({ success: true, user });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
};

const updateUserAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }
    const avatarUrl = await userService.updateUserAvatar(req.user.id, req.file.filename);
    res.json({ success: true, avatar: avatarUrl });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  signup,
  login,
  googleAuth,
  getUserProfile,
  updateUserProfile,
  updateUserAvatar,
};
