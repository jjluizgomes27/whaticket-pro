import express from "express";
import isAuth from "../middleware/isAuth";
import * as EmailController from "../controllers/EmailController";
import { createUpload, DEFAULT_ALLOWED_MIMES } from "../config/uploadFactory";
import validateUploadedFiles from "../middleware/validateUploadedFiles";

const emailRoutes = express.Router();

const emailAttachmentMimes = [
  ...DEFAULT_ALLOWED_MIMES,
  "application/octet-stream",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
  "application/rtf",
  "text/csv",
  "application/json",
  "application/xml",
  "text/xml"
];

const uploadEmailAttachments = createUpload({
  privacy: "private",
  subfolder: "email-attachments",
  allowedMimes: emailAttachmentMimes,
  limits: {
    fileSize: 25 * 1024 * 1024,
    files: 10
  }
});

emailRoutes.get("/email/accounts", isAuth, EmailController.accounts);
emailRoutes.post("/email/accounts", isAuth, EmailController.storeAccount);
emailRoutes.put("/email/accounts/:accountId", isAuth, EmailController.updateEmailAccount);
emailRoutes.delete("/email/accounts/:accountId", isAuth, EmailController.removeAccount);
emailRoutes.post("/email/accounts/:accountId/test", isAuth, EmailController.testEmailAccount);
emailRoutes.post("/email/accounts/:accountId/sync", isAuth, EmailController.syncEmailAccount);

emailRoutes.get("/email/labels", isAuth, EmailController.labels);
emailRoutes.post("/email/labels", isAuth, EmailController.storeLabel);
emailRoutes.put("/email/labels/:labelId", isAuth, EmailController.updateEmailLabel);
emailRoutes.delete("/email/labels/:labelId", isAuth, EmailController.removeLabel);

emailRoutes.get("/email/messages", isAuth, EmailController.messages);
emailRoutes.get("/email/messages/:messageId", isAuth, EmailController.show);
emailRoutes.patch("/email/messages/:messageId/read", isAuth, EmailController.markRead);
emailRoutes.patch("/email/messages/:messageId/star", isAuth, EmailController.star);
emailRoutes.post("/email/messages/:messageId/labels", isAuth, EmailController.addLabels);
emailRoutes.delete("/email/messages/:messageId/labels/:labelId", isAuth, EmailController.removeMessageLabel);
emailRoutes.post(
  "/email/send",
  isAuth,
  uploadEmailAttachments.array("attachments", 10),
  validateUploadedFiles({ allowedMimes: emailAttachmentMimes }),
  EmailController.send
);

export default emailRoutes;
