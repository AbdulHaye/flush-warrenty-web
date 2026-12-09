const express = require("express");
const router = express.Router();
const tokenController = require("../controllers/tokenController");

// POST /refresh-token was removed: it exposed new OAuth tokens to any caller.
router.get("/refresh-and-update-token", tokenController.refreshAndUpdateToken);

module.exports = router;
