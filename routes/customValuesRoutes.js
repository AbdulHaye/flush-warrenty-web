const express = require("express");
const router = express.Router();
const customValuesController = require("../controllers/customValuesController");
const { requireAdmin } = require("../middleware/auth");

// Custom values hold the OAuth token — admin only (x-admin-key header).
router.use(requireAdmin);
router.get("/:id", customValuesController.getCustomValue);
router.put("/:id", customValuesController.updateCustomValue);

module.exports = router;
