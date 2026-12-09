const ghlService = require("../services/ghlService");
const { handleError } = require("../utils/errorHandler");

// Refreshes the legacy OAuth token stored in the GHL custom value.
// Safe to call from a cron / GHL workflow: it never returns the token itself.
exports.refreshAndUpdateToken = async (req, res) => {
  try {
    const fresh = await ghlService.refreshStoredOAuthToken();
    res.json({
      message: "Token refreshed and updated successfully",
      expiresAt: new Date(fresh.expiresAt).toISOString(),
    });
  } catch (error) {
    handleError(res, "Failed to refresh and update token", error);
  }
};
