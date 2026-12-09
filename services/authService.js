const crypto = require("crypto");
const config = require("../config/config");

const HASH_PREFIX = "scrypt$";

const safeEqual = (a, b) => {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  return ba.length === bb.length && crypto.timingSafeEqual(ba, bb);
};
exports.safeEqual = safeEqual;

/* ---------- Passwords (scrypt, stored in the GHL password field) ---------- */

exports.hashPassword = (password) => {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${HASH_PREFIX}${salt}$${hash}`;
};

exports.isHashed = (stored) => String(stored || "").startsWith(HASH_PREFIX);

// Supports legacy plaintext values so existing customers can still log in;
// the caller re-hashes on success.
exports.verifyPassword = (password, stored) => {
  if (!stored) return false;
  if (!exports.isHashed(stored)) return safeEqual(password, stored);
  const [salt, hash] = stored.slice(HASH_PREFIX.length).split("$");
  const candidate = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return safeEqual(candidate, hash);
};

/* ---------- Signed tokens (session + reset) ---------- */

const secret = () => {
  if (!config.sessionSecret) throw new Error("SESSION_SECRET is not set");
  return config.sessionSecret;
};

const sign = (payload) => {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${sig}`;
};

const verify = (token) => {
  const [body, sig] = String(token || "").split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  if (!safeEqual(sig, expected)) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString());
  return payload.exp > Date.now() ? payload : null;
};

exports.createSession = (contactId) =>
  sign({ t: "session", cid: contactId, exp: Date.now() + config.sessionTtlMs });

exports.readSession = (token) => {
  const p = verify(token);
  return p && p.t === "session" ? p.cid : null;
};

// Reset token is bound to the current password value, so it stops working
// as soon as the password is changed (single use).
const pwFingerprint = (stored) =>
  crypto.createHash("sha256").update(String(stored || "")).digest("base64url").slice(0, 16);

exports.createResetToken = (contactId, storedPassword) =>
  sign({ t: "reset", cid: contactId, pw: pwFingerprint(storedPassword), exp: Date.now() + config.resetTtlMs });

exports.readResetToken = (token) => {
  const p = verify(token);
  return p && p.t === "reset" ? p : null;
};

exports.resetTokenMatches = (payload, storedPassword) =>
  safeEqual(payload.pw, pwFingerprint(storedPassword));
