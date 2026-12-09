const axios = require("axios");
const qs = require("qs");
const config = require("../config/config");

const ghlApi = axios.create({
  baseURL: config.ghlApiUrl,
  headers: {
    Authorization: `Bearer ${config.ghlApiToken}`,
    Accept: "application/json",
    Version: config.ghlApiVersion,
    "Content-Type": "application/json",
  },
});

const customValuePath = (id) =>
  `/locations/${config.ghlLocationId}/customValues/${encodeURIComponent(id)}`;

// v2 returns `customFields`; the frontend reads the v1 name `customField`.
const normalizeContact = (contact) =>
  contact && {
    ...contact,
    customField: contact.customFields || contact.customField || [],
  };

// Accepts v1 customField ([{id, value}] or {id: value}) and sends v2 customFields.
const toV2CustomFields = (customField) => {
  const list = Array.isArray(customField)
    ? customField
    : Object.entries(customField).map(([id, value]) => ({ id, value }));
  return list.map(({ id, value, field_value }) => ({
    id,
    field_value: field_value !== undefined ? field_value : value,
  }));
};

const toV2ContactBody = ({ customField, customFields, ...rest } = {}) => {
  const source = customField || customFields;
  if (!source) return rest;
  return { ...rest, customFields: toV2CustomFields(source) };
};

exports.getFieldValue = (contact, fieldId) =>
  (contact?.customField || []).find((f) => f.id === fieldId)?.value;

/* ---------- Contacts ---------- */

exports.getContact = async (id) => {
  const { data } = await ghlApi.get(`/contacts/${encodeURIComponent(id)}`);
  return normalizeContact(data.contact);
};

exports.updateContact = async (id, body) => {
  const { data } = await ghlApi.put(
    `/contacts/${encodeURIComponent(id)}`,
    toV2ContactBody(body)
  );
  return normalizeContact(data.contact);
};

// Create, or update the contact with the same email/phone.
exports.upsertContact = async (body) => {
  const { data } = await ghlApi.post("/contacts/upsert", {
    ...toV2ContactBody(body),
    locationId: config.ghlLocationId,
  });
  return normalizeContact(data.contact);
};

// Exact (case-insensitive) email lookup. Returns the full contact or null.
exports.findContactByEmail = async (email) => {
  const wanted = String(email || "").trim().toLowerCase();
  if (!wanted) return null;
  const { data } = await ghlApi.post("/contacts/search", {
    locationId: config.ghlLocationId,
    pageLimit: 20,
    filters: [{ field: "email", operator: "eq", value: wanted }],
  });
  const match = (data.contacts || []).find(
    (c) => (c.email || "").toLowerCase() === wanted
  );
  return match ? exports.getContact(match.id) : null;
};

/* ---------- Custom values ---------- */

exports.getCustomValue = async (id) => {
  const { data } = await ghlApi.get(customValuePath(id));
  return data.customValue;
};

exports.updateCustomValue = async (id, body) => {
  // v2 requires `name` on update; reuse the existing one if not supplied.
  const name = body.name || (await exports.getCustomValue(id)).name;
  const { data } = await ghlApi.put(customValuePath(id), { ...body, name });
  return data.customValue;
};

/* ---------- Legacy OAuth token (stored in a custom value) ---------- */

exports.refreshToken = async (refreshToken) => {
  const payload = qs.stringify({
    client_id: config.ghlClientId,
    client_secret: config.ghlClientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    user_type: "Location",
    redirect_uri: config.redirectUri,
  });
  const { data } = await axios.post(config.ghlAuthUrl, payload, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
  });
  return { ...data, expiresAt: Date.now() + data.expires_in * 1000 };
};

let refreshing = null; // dedupe concurrent refreshes (refresh tokens rotate)

exports.refreshStoredOAuthToken = () => {
  refreshing =
    refreshing ||
    (async () => {
      const stored = JSON.parse(
        (await exports.getCustomValue(config.customValueId)).value || "{}"
      );
      if (!stored.refresh_token) {
        throw new Error("No OAuth refresh_token stored in GHL custom value");
      }
      const fresh = await exports.refreshToken(stored.refresh_token);
      await exports.updateCustomValue(config.customValueId, {
        value: JSON.stringify(fresh),
      });
      return fresh;
    })().finally(() => {
      refreshing = null;
    });
  return refreshing;
};

exports.getOAuthAccessToken = async () => {
  const stored = JSON.parse(
    (await exports.getCustomValue(config.customValueId)).value || "{}"
  );
  const fourHours = 4 * 60 * 60 * 1000;
  if (stored.access_token && stored.expiresAt - Date.now() > fourHours) {
    return stored.access_token;
  }
  return (await exports.refreshStoredOAuthToken()).access_token;
};

/* ---------- File upload (contract PDF + signature) ---------- */

const postFiles = async (contactId, files, token) => {
  const form = new FormData();
  for (const { fieldId, buffer, filename, mimetype } of files) {
    form.append(fieldId, new Blob([buffer], { type: mimetype }), filename);
  }
  const url =
    `${config.ghlApiUrl}/forms/upload-custom-files` +
    `?contactId=${encodeURIComponent(contactId)}&locationId=${config.ghlLocationId}`;
  return fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json",
      Version: config.ghlApiVersion,
    },
    body: form,
  });
};

// Tries the Private Integration token first, falls back to the legacy OAuth token.
exports.uploadContactFiles = async (contactId, files) => {
  let res = await postFiles(contactId, files, config.ghlApiToken);
  if (res.status === 401 || res.status === 403) {
    console.warn("Upload with Private Integration token refused; trying OAuth token");
    res = await postFiles(contactId, files, await exports.getOAuthAccessToken());
  }
  if (!res.ok) {
    throw new Error(`GHL upload failed (${res.status}): ${await res.text()}`);
  }
  return res.json().catch(() => ({}));
};

/* ---------- Inbound webhooks ---------- */

exports.triggerWebhook = (url, payload) =>
  axios.post(url, payload, { headers: { "Content-Type": "application/json" } });
