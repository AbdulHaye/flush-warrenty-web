const ghlService = require("../services/ghlService");
const config = require("../config/config");
const { handleError } = require("../utils/errorHandler");

// Fields the public (not-logged-in) purchase flow may never read or write.
const PROTECTED_FIELD_IDS = [config.fields.password];
const ALLOWED_TOP_LEVEL = [
  "firstName", "lastName", "name", "email", "phone", "address1",
  "city", "state", "postalCode", "country", "tags", "source",
];

const stripProtected = (contact) =>
  contact && {
    ...contact,
    customField: (contact.customField || []).filter(
      (f) => !PROTECTED_FIELD_IDS.includes(f.id)
    ),
    customFields: undefined,
  };
exports.stripProtected = stripProtected;

// Whitelist the body so the browser can't set arbitrary GHL fields.
const cleanBody = (body = {}) => {
  const out = {};
  for (const key of ALLOWED_TOP_LEVEL) if (body[key] !== undefined) out[key] = body[key];
  const cf = body.customField || body.customFields;
  if (cf) {
    const list = Array.isArray(cf)
      ? cf
      : Object.entries(cf).map(([id, value]) => ({ id, value }));
    out.customField = list.filter((f) => f && f.id && !PROTECTED_FIELD_IDS.includes(f.id));
  }
  return out;
};

exports.getContact = async (req, res) => {
  try {
    const contact = await ghlService.getContact(req.params.id);
    res.json({ contact: stripProtected(contact) });
  } catch (error) {
    handleError(res, "Failed to fetch contact", error, error.response?.status === 404 ? 404 : 500);
  }
};

exports.updateContact = async (req, res) => {
  try {
    const contact = await ghlService.updateContact(req.params.id, cleanBody(req.body));
    res.json({ contact: stripProtected(contact) });
  } catch (error) {
    handleError(res, "Failed to update contact", error);
  }
};

exports.upsertContact = async (req, res) => {
  try {
    const contact = await ghlService.upsertContact(cleanBody(req.body));
    res.json({ contact: stripProtected(contact) });
  } catch (error) {
    const msg = error.response?.data?.message;
    handleError(res, typeof msg === "string" ? msg : "Failed to save contact", error,
      error.response?.status === 400 ? 400 : 500);
  }
};

// multipart: `contract` (PDF) + `signature` (PNG)
exports.uploadAgreementFiles = async (req, res) => {
  try {
    const pdf = req.files?.contract?.[0];
    const sig = req.files?.signature?.[0];
    if (!pdf || !sig) return res.status(400).json({ error: "contract and signature files are required" });
    if (pdf.mimetype !== "application/pdf" || !sig.mimetype.startsWith("image/")) {
      return res.status(400).json({ error: "Invalid file types" });
    }
    await ghlService.uploadContactFiles(req.params.id, [
      { fieldId: config.fields.contractPdf, buffer: pdf.buffer, filename: "contract.pdf", mimetype: pdf.mimetype },
      { fieldId: config.fields.signature, buffer: sig.buffer, filename: "signature.png", mimetype: sig.mimetype },
    ]);
    res.json({ ok: true });
  } catch (error) {
    handleError(res, "Failed to upload agreement files", error);
  }
};
