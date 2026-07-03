import { Request, Response } from "express";
import AppError from "../errors/AppError";
import {
  createEmailMarketingCampaign,
  deleteEmailMarketingCampaign,
  emailMarketingSummary,
  listEmailMarketingCampaigns,
  listEmailMarketingRecipients,
  previewAudience,
  setEmailMarketingStatus,
  showEmailMarketingCampaign,
  updateEmailMarketingCampaign
} from "../services/EmailMarketingService/EmailMarketingService";

const currentUser = (req: Request) => ({
  id: Number(req.user.id),
  companyId: Number(req.user.companyId),
  profile: req.user.profile
});

export const index = async (req: Request, res: Response): Promise<Response> => {
  const { searchParam, pageNumber } = req.query as any;
  const data = await listEmailMarketingCampaigns({
    ...currentUser(req),
    userId: Number(req.user.id),
    searchParam,
    pageNumber
  });
  return res.json(data);
};

export const summary = async (req: Request, res: Response): Promise<Response> => {
  const data = await emailMarketingSummary(currentUser(req));
  return res.json(data);
};

export const store = async (req: Request, res: Response): Promise<Response> => {
  const record = await createEmailMarketingCampaign(req.body, currentUser(req));
  return res.status(201).json(record);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const record = await showEmailMarketingCampaign(Number(req.params.id), currentUser(req));
  return res.json(record);
};

export const update = async (req: Request, res: Response): Promise<Response> => {
  const record = await updateEmailMarketingCampaign(Number(req.params.id), req.body, currentUser(req));
  return res.json(record);
};

export const remove = async (req: Request, res: Response): Promise<Response> => {
  await deleteEmailMarketingCampaign(Number(req.params.id), currentUser(req));
  return res.status(200).json({ message: "Campanha de email removida" });
};

export const pause = async (req: Request, res: Response): Promise<Response> => {
  const record = await setEmailMarketingStatus(Number(req.params.id), "PAUSADA", currentUser(req));
  return res.json(record);
};

export const cancel = async (req: Request, res: Response): Promise<Response> => {
  const record = await setEmailMarketingStatus(Number(req.params.id), "CANCELADA", currentUser(req));
  return res.json(record);
};

export const restart = async (req: Request, res: Response): Promise<Response> => {
  const record = await setEmailMarketingStatus(Number(req.params.id), "PROGRAMADA", currentUser(req));
  return res.json(record);
};

export const recipients = async (req: Request, res: Response): Promise<Response> => {
  const data = await listEmailMarketingRecipients(Number(req.params.id), currentUser(req), req.query as any);
  return res.json(data);
};

export const audiencePreview = async (req: Request, res: Response): Promise<Response> => {
  const data = await previewAudience({
    companyId: Number(req.user.companyId),
    tagIds: req.body?.tagIds || [],
    onlyActiveContacts: req.body?.onlyActiveContacts !== false
  });
  return res.json(data);
};

export const uploadImage = async (req: Request, res: Response): Promise<Response> => {
  const file = Array.isArray(req.files) ? req.files[0] as Express.Multer.File : null;
  if (!file) throw new AppError("Imagem nao enviada", 400);

  const backendUrl = (process.env.BACKEND_URL || "").replace(/\/$/, "");
  const relativeUrl = `/public/company${req.user.companyId}/email-marketing/images/${file.filename}`;
  return res.status(201).json({
    name: file.originalname,
    filename: file.filename,
    url: backendUrl ? `${backendUrl}${relativeUrl}` : relativeUrl
  });
};
