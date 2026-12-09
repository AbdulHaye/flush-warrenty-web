const ghlService = require("../services/ghlService");
const authService = require("../services/authService");
const config = require("../config/config");
const { handleError } = require("../utils/errorHandler");
const { stripProtected } = require("./contactsController");

const PW = config.fields.password;
const MIN_PASSWORD = 8;

// Simple in-memory rate limit per key (IP or email).
const hits = new Map();
const tooMany = (key, limit, windowMs) => {
  const now = Date.now();
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(key, list);
  return list.length > limit;
};
setInterval(() => hits.clear(), 60 * 60 * 1000).unref();

exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
  if (tooMany(`login:${req.ip}`, 20, 15 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many attempts. Try again later." });
  }
  try {
    const contact = await ghlService.findContactByEmail(email);
    const stored = contact && ghlService.getFieldValue(contact, PW);
    if (!contact) return res.status(401).json({ error: "No contact found with this email" });
    if (!stored) return res.status(401).json({ error: "No password set for this account. Please sign up first." });
    if (!authService.verifyPassword(password, stored)) {
      return res.status(401).json({ error: "Invalid password" });
    }
    // Upgrade legacy plaintext passwords to a hash on first successful login.
    if (!authService.isHashed(stored)) {
      await ghlService.updateContact(contact.id, {
        customField: [{ id: PW, value: authService.hashPassword(password) }],
      });
    }
    res.json({ token: authService.createSession(contact.id), contactId: contact.id });
  } catch (error) {
    handleError(res, "Error logging in. Please try again.", error);
  }
};

exports.signup = async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return res.status(400).json({ error: "Email and password are required" });
  if (String(password).length < MIN_PASSWORD) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters` });
  }
  if (tooMany(`signup:${req.ip}`, 10, 15 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many requests. Please wait a moment and try again." });
  }
  try {
    const contact = await ghlService.findContactByEmail(email);
    if (!contact) return res.status(404).json({ error: "No contact found with this exact email address" });
    if (ghlService.getFieldValue(contact, PW)) {
      return res.status(409).json({ error: "An account already exists with this email. Please login instead." });
    }
    await ghlService.updateContact(contact.id, {
      customField: [{ id: PW, value: authService.hashPassword(password) }],
    });
    res.json({ ok: true });
  } catch (error) {
    handleError(res, "Error signing up. Please try again.", error);
  }
};

// Always answers the same way so it can't be used to discover emails.
exports.forgotPassword = async (req, res) => {
  const { email } = req.body || {};
  const generic = { ok: true, message: "If that email has an account, reset instructions have been sent." };
  if (!email) return res.status(400).json({ error: "Please enter your email address" });
  if (tooMany(`forgot:${String(email).toLowerCase()}`, 5, 60 * 60 * 1000)) {
    return res.status(429).json({ error: "Too many reset requests. Try again in an hour." });
  }
  try {
    const contact = await ghlService.findContactByEmail(email);
    const stored = contact && ghlService.getFieldValue(contact, PW);
    if (contact && stored) {
      const token = authService.createResetToken(contact.id, stored);
      await ghlService.triggerWebhook(config.ghlResetWebhookUrl, {
        email: contact.email,
        resetLink: `${config.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`,
      });
    }
    res.json(generic);
  } catch (error) {
    handleError(res, "Could not send reset email. Please try again.", error);
  }
};

exports.resetPassword = async (req, res) => {
  const { token, password } = req.body || {};
  if (!token || !password) return res.status(400).json({ error: "Token and password are required" });
  if (String(password).length < MIN_PASSWORD) {
    return res.status(400).json({ error: `Password must be at least ${MIN_PASSWORD} characters` });
  }
  const payload = authService.readResetToken(token);
  if (!payload) return res.status(400).json({ error: "This reset link is invalid or has expired" });
  try {
    const contact = await ghlService.getContact(payload.cid);
    if (!authService.resetTokenMatches(payload, ghlService.getFieldValue(contact, PW))) {
      return res.status(400).json({ error: "This reset link has already been used" });
    }
    await ghlService.updateContact(contact.id, {
      customField: [{ id: PW, value: authService.hashPassword(password) }],
    });
    res.json({ ok: true });
  } catch (error) {
    handleError(res, "Could not reset password. Please try again.", error);
  }
};

exports.me = async (req, res) => {
  try {
    const contact = await ghlService.getContact(req.contactId);
    res.json({ contact: stripProtected(contact) });
  } catch (error) {
    handleError(res, "Error fetching user data", error);
  }
};
