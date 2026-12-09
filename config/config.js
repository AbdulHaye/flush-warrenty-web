require("dotenv").config();

const env = process.env;

module.exports = {
  port: env.PORT || 3000,

  // GoHighLevel API v2
  ghlApiUrl: "https://services.leadconnectorhq.com",
  ghlApiVersion: "2021-07-28",
  // Private Integration token (GHL > Settings > Private Integrations).
  ghlApiToken: env.GHL_API_TOKEN || env.VITE_GHL_API_TOKEN,
  ghlLocationId: env.GHL_LOCATION_ID || env.VITE_GHL_LOCATION_ID,

  // Legacy OAuth app (only used as a fallback for file uploads).
  ghlAuthUrl: "https://services.leadconnectorhq.com/oauth/token",
  ghlClientId: env.GHL_CLIENT_ID || env.VITE_GHL_CLIENT_ID,
  ghlClientSecret: env.GHL_CLIENT_SECRET || env.VITE_GHL_CLIENT_SECRET,
  redirectUri:
    env.GHL_OAUTH_REDIRECT_URI ||
    "https://webhook.site/ec94c8d3-0d37-4c5f-9587-ce56db72d44c/oauth/callback",
  customValueId: "ZKXV4IYMT4uPQkQ0GV3G", // custom value holding OAuth token JSON

  // GHL contact custom-field IDs
  fields: {
    password: "bPKri73yB589zkIAnxeC",
    contractPdf: "SQve6zC3OD09c0tyTCH0",
    signature: "vqQ4QmImBvhSqJuQmOZ5",
  },

  // NMI
  nmiApiUrl: env.NMI_API_URL,
  nmiSecurityKey: env.NMI_SECURITY_KEY,
  nmiSigningKey: env.NMI_SIGNING_KEY,
  ghlWebhookUrl: env.GHL_WEBHOOK_URL,

  // Auth
  sessionSecret: env.SESSION_SECRET,
  sessionTtlMs: 7 * 24 * 60 * 60 * 1000,
  resetTtlMs: 60 * 60 * 1000,
  frontendUrl: (env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, ""),
  ghlResetWebhookUrl:
    env.GHL_RESET_WEBHOOK_URL ||
    "https://services.leadconnectorhq.com/hooks/YihBpZKyQw1X7pKsmqdp/webhook-trigger/b45a2287-8989-4205-967b-545143ee656e",

  // Comma-separated list of allowed browser origins. Empty = allow all (dev only).
  corsOrigins: (env.CORS_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  adminApiKey: env.ADMIN_API_KEY,
};
