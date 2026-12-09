// Logs the real error server-side, sends only a generic message to the client.
exports.handleError = (res, message, error, status = 500) => {
  const detail = error?.response?.data || error?.message || error;
  console.error(`${message}:`, typeof detail === "string" ? detail : JSON.stringify(detail));
  const upstream = error?.response?.status;
  res.status(upstream === 429 ? 429 : status).json({ error: message });
};
