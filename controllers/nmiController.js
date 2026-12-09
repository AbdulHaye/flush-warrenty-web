const nmiService = require("../services/nmiService");
const ghlService = require("../services/ghlService");
const config = require("../config/config");
const { safeEqual } = require("../services/authService");

// NMI fields the browser is allowed to send. security_key is added server-side.
const ALLOWED_NMI_PARAMS = [
  "recurring", "start_date", "plan_amount", "plan_payments", "month_frequency",
  "day_of_month", "payment", "ccnumber", "ccexp", "cvv", "checkaba", "check_account",
  "check_name", "account_type", "check_type", "first_name", "last_name", "address1",
  "city", "state", "zip", "country", "email", "phone", "order_description",
  "payment_token",
];

const crypto = require("crypto");
const webhookIsVerified = (rawBody, signingKey, nonce, signature) => {
  const computed = crypto
    .createHmac("sha256", signingKey)
    .update(`${nonce}.${rawBody}`)
    .digest("hex");
  return safeEqual(signature, computed);
};

const addTag = async (contactId, tag) => {
  const contact = await ghlService.getContact(contactId);
  const tags = [...new Set([...(contact.tags || []), tag])];
  await ghlService.updateContact(contactId, { tags });
};

exports.createSubscription = async (req, res) => {
  try {
    if (!config.nmiSecurityKey) throw new Error("NMI_SECURITY_KEY is not set");
    const incoming = new URLSearchParams(req.body?.params || "");
    const params = new URLSearchParams();
    for (const key of ALLOWED_NMI_PARAMS) {
      if (incoming.has(key)) params.append(key, incoming.get(key));
    }
    if (params.get("recurring") !== "add_subscription") {
      return res.status(400).json({ error: "Only subscriptions are supported" });
    }
    params.append("security_key", config.nmiSecurityKey);

    const data = await nmiService.createSubscription(params.toString());
    const result = Object.fromEntries(new URLSearchParams(data).entries());
    console.log("NMI subscription result:", {
      contactId: req.body?.contactId,
      response: result.response,
      responsetext: result.responsetext,
      transactionid: result.transactionid,
    });

    if (req.body?.contactId) {
      try {
        if (result.response === "1") await addTag(req.body.contactId, "Payment-Successful");
        else if (result.response === "2" || result.response === "3")
          await addTag(req.body.contactId, "Payment-Declined");
      } catch (ghlError) {
        console.error("Failed to tag GHL contact:", ghlError.message);
      }
    }

    // Only pass back what the browser needs.
    res.send(
      new URLSearchParams({
        response: result.response || "",
        responsetext: result.responsetext || "",
        transactionid: result.transactionid || "",
        subscription_id: result.subscription_id || "",
      }).toString()
    );
  } catch (error) {
    console.error("NMI subscription error:", error.message);
    res.status(500).json({ error: "Payment could not be processed" });
  }
};

exports.handleWebhook = async (req, res) => {
  try {
    const sigHeader = req.headers["webhook-signature"];
    if (!sigHeader) throw new Error("signature header missing");

    const matches = sigHeader.match(/t=(.*),s=(.*)/);
    if (!matches) throw new Error("unrecognized signature format");
    const [, nonce, signature] = matches;

    if (!config.nmiSigningKey || !webhookIsVerified(req.rawBody, config.nmiSigningKey, nonce, signature)) {
      throw new Error("invalid signature");
    }

    console.log("NMI webhook verified:", req.body?.event_type, req.body?.event_id);
    await ghlService.triggerWebhook(config.ghlWebhookUrl, req.body);
    res.status(200).json({ message: "Webhook processed successfully" });
  } catch (error) {
    console.error("NMI webhook rejected:", error.message, error.response?.status || "");
    res.status(400).json({ error: "Invalid webhook" });
  }
};
