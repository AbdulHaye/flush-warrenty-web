const express = require("express");
const multer = require("multer");
const router = express.Router();
const contactsController = require("../controllers/contactsController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 2 },
});

router.post("/upsert", contactsController.upsertContact);
router.get("/:id", contactsController.getContact);
router.put("/:id", contactsController.updateContact);
router.post(
  "/:id/agreement-files",
  upload.fields([
    { name: "contract", maxCount: 1 },
    { name: "signature", maxCount: 1 },
  ]),
  contactsController.uploadAgreementFiles
);

module.exports = router;
