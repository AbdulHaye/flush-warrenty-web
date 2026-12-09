const express = require("express");
const cors = require("cors");
const config = require("./config/config");

const required = ["ghlApiToken", "ghlLocationId", "sessionSecret", "nmiSecurityKey"];
const missing = required.filter((k) => !config[k]);
if (missing.length) console.warn("⚠ Missing config:", missing.join(", "), "— check .env");

const app = express();
app.set("trust proxy", 1);

// CORS: lock to CORS_ORIGINS in production; open in dev if unset.
if (!config.corsOrigins.length) console.warn("⚠ CORS_ORIGINS not set — allowing all origins");
app.use(
  cors({
    origin: config.corsOrigins.length ? config.corsOrigins : true,
  })
);

app.use(
  express.json({
    limit: "1mb",
    verify: (req, res, buf) => {
      req.rawBody = buf.toString();
    },
  })
);

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/contacts", require("./routes/contactsRoutes"));
app.use("/api/custom-values", require("./routes/customValuesRoutes"));
app.use("/api", require("./routes/tokenRoutes"));
app.use("/api", require("./routes/nmiRoutes"));

app.get("/api/health", (req, res) => res.json({ ok: true }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.message);
  res.status(err.status || 500).json({ error: "Server error" });
});

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});
