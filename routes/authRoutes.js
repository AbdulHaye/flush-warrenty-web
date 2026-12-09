const express = require("express");
const router = express.Router();
const authController = require("../controllers/authController");
const { requireSession } = require("../middleware/auth");

router.post("/login", authController.login);
router.post("/signup", authController.signup);
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);
router.get("/me", requireSession, authController.me);

module.exports = router;
