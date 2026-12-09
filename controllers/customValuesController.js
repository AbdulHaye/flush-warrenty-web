const ghlService = require("../services/ghlService");
const { handleError } = require("../utils/errorHandler");

exports.getCustomValue = async (req, res) => {
  try {
    res.json(await ghlService.getCustomValue(req.params.id));
  } catch (error) {
    handleError(res, "Failed to fetch custom value", error);
  }
};

exports.updateCustomValue = async (req, res) => {
  try {
    res.json(await ghlService.updateCustomValue(req.params.id, req.body));
  } catch (error) {
    handleError(res, "Failed to update custom value", error);
  }
};
