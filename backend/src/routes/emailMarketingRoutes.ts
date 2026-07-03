import express, { Request, Response, NextFunction } from "express";
import isAuth from "../middleware/isAuth";
import { checkAnyPermission, checkPermission } from "../middleware/checkPermission";
import * as EmailMarketingController from "../controllers/EmailMarketingController";
import { createUpload } from "../config/uploadFactory";

const routes = express.Router();

const imageUpload = createUpload({
  privacy: "public",
  subfolder: "email-marketing",
  dynamic: true,
  paramId: "assetBucket",
  allowedMimes: ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"],
  limits: {
    fileSize: 8 * 1024 * 1024,
    files: 1
  }
});

const onlyImageBucket = (req: Request, res: Response, next: NextFunction) => {
  if (req.params.assetBucket !== "images") {
    return res.status(400).json({ error: "Pasta de asset invalida" });
  }
  return next();
};

routes.get("/email-marketing/summary", isAuth, checkAnyPermission(["email-marketing.view", "email-marketing.reports"]), EmailMarketingController.summary);
routes.post("/email-marketing/preview-audience", isAuth, checkAnyPermission(["email-marketing.view", "email-marketing.create"]), EmailMarketingController.audiencePreview);
routes.get("/email-marketing", isAuth, checkPermission("email-marketing.view"), EmailMarketingController.index);
routes.post("/email-marketing", isAuth, checkPermission("email-marketing.create"), EmailMarketingController.store);
routes.get("/email-marketing/:id", isAuth, checkPermission("email-marketing.view"), EmailMarketingController.show);
routes.put("/email-marketing/:id", isAuth, checkPermission("email-marketing.edit"), EmailMarketingController.update);
routes.delete("/email-marketing/:id", isAuth, checkPermission("email-marketing.delete"), EmailMarketingController.remove);
routes.post("/email-marketing/:id/pause", isAuth, checkPermission("email-marketing.edit"), EmailMarketingController.pause);
routes.post("/email-marketing/:id/cancel", isAuth, checkPermission("email-marketing.edit"), EmailMarketingController.cancel);
routes.post("/email-marketing/:id/restart", isAuth, checkPermission("email-marketing.edit"), EmailMarketingController.restart);
routes.get("/email-marketing/:id/recipients", isAuth, checkAnyPermission(["email-marketing.view", "email-marketing.reports"]), EmailMarketingController.recipients);
routes.post(
  "/email-marketing/assets/:assetBucket",
  isAuth,
  checkAnyPermission(["email-marketing.create", "email-marketing.edit"]),
  onlyImageBucket,
  imageUpload.array("file", 1),
  EmailMarketingController.uploadImage
);

export default routes;
