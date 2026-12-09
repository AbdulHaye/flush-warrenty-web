// All GoHighLevel / auth calls go through our backend (VITE_SERVER_BASE_URL).
// No GHL or NMI secret may ever be used in the browser — VITE_* vars are public.
import axios from "axios";

export const api = axios.create({
  baseURL: `${import.meta.env.VITE_SERVER_BASE_URL || ""}/api`,
  headers: { Accept: "application/json" },
});

const SESSION_KEY = "authToken";
export const getSession = () => localStorage.getItem(SESSION_KEY);
export const clearSession = () => {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem("contactId");
};

// Server error message if there is one, else the fallback.
export const apiErrorMessage = (error, fallback) =>
  error?.response?.data?.error || fallback;

/* ---------- Contacts (public purchase flow) ---------- */

export const getContact = async (id) =>
  (await api.get(`/contacts/${encodeURIComponent(id)}`)).data.contact;

export const updateContact = async (id, contact) =>
  (await api.put(`/contacts/${encodeURIComponent(id)}`, contact)).data.contact;

// Create, or update if a contact with the same email/phone exists.
export const upsertContact = async (contact) =>
  (await api.post("/contacts/upsert", contact)).data.contact;

export const uploadAgreementFiles = async (id, pdfBlob, signatureBlob) => {
  const form = new FormData();
  form.append("contract", pdfBlob, "contract.pdf");
  form.append("signature", signatureBlob, "signature.png");
  await api.post(`/contacts/${encodeURIComponent(id)}/agreement-files`, form);
};

/* ---------- Auth ---------- */

export const login = async (email, password) => {
  const { data } = await api.post("/auth/login", { email, password });
  localStorage.setItem(SESSION_KEY, data.token);
  localStorage.setItem("contactId", data.contactId);
  return data;
};

export const signup = (email, password) =>
  api.post("/auth/signup", { email, password });

export const forgotPassword = async (email) =>
  (await api.post("/auth/forgot-password", { email })).data;

export const resetPassword = (token, password) =>
  api.post("/auth/reset-password", { token, password });

export const getMe = async () =>
  (
    await api.get("/auth/me", {
      headers: { Authorization: `Bearer ${getSession()}` },
    })
  ).data.contact;

/* ---------- Payments ---------- */

export const createSubscription = async (params, contactId) =>
  (await api.post("/nmi-subscription", { params, contactId })).data;
