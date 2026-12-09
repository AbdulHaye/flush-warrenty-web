const authService = require("../services/authService");
const config = require("../config/config");

// Requires `Authorization: Bearer <session token>` from /api/auth/login.
exports.requireSession = (req, res, next) => {
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  const contactId = token && authService.readSession(token);
  if (!contactId) return res.status(401).json({ error: "Not logged in" });
  req.contactId = contactId;
  next();
};

// Requires `x-admin-key: <ADMIN_API_KEY>`. Disabled entirely if no key is configured.
exports.requireAdmin = (req, res, next) => {
  const key = req.headers["x-admin-key"];
  if (!config.adminApiKey || !key || !authService.safeEqual(key, config.adminApiKey)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  next();
};
