import { Request, Response } from "express";
import AppError from "../errors/AppError";
import User from "../models/User";
import {
  createAccount,
  createLabel,
  deleteAccount,
  deleteLabel,
  addLabelsToMessage,
  listAccounts,
  listLabels,
  listMessages,
  removeLabelFromMessage,
  sendEmail,
  showMessage,
  syncAccount,
  testAccount,
  toggleStar,
  updateAccount,
  updateLabel,
  updateRead
} from "../services/EmailService/EmailService";

const canManageEmailConnections = async (userId: number, profile: string): Promise<boolean> => {
  if (profile === "admin") return true;

  const user = await User.findByPk(userId, {
    attributes: ["allowConnections"]
  });

  return user?.allowConnections === "enabled";
};

const ensureEmailConnectionManager = async (userId: number, profile: string): Promise<void> => {
  if (!(await canManageEmailConnections(userId, profile))) {
    throw new AppError("ERR_NO_PERMISSION", 403);
  }
};

export const accounts = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const manage = req.query.manage === "1" || req.query.manage === "true";
  const canManage = manage ? await canManageEmailConnections(Number(id), profile) : false;
  const data = await listAccounts(companyId, Number(id), profile, canManage);
  return res.json(data);
};

export const storeAccount = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  await ensureEmailConnectionManager(Number(id), profile);
  const account = await createAccount(companyId, Number(id), req.body);
  return res.status(201).json(account);
};

export const updateEmailAccount = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  await ensureEmailConnectionManager(Number(id), profile);
  const { accountId } = req.params;
  const account = await updateAccount(Number(accountId), companyId, req.body);
  return res.json(account);
};

export const removeAccount = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  await ensureEmailConnectionManager(Number(id), profile);
  const { accountId } = req.params;
  await deleteAccount(Number(accountId), companyId);
  return res.status(204).send();
};

export const labels = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id } = req.user;
  const data = await listLabels(companyId, Number(id));
  return res.json(data);
};

export const storeLabel = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id } = req.user;
  const label = await createLabel(companyId, Number(id), req.body);
  return res.status(201).json(label);
};

export const updateEmailLabel = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id } = req.user;
  const { labelId } = req.params;
  const label = await updateLabel(Number(labelId), companyId, Number(id), req.body);
  return res.json(label);
};

export const removeLabel = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id } = req.user;
  const { labelId } = req.params;
  await deleteLabel(Number(labelId), companyId, Number(id));
  return res.status(204).send();
};

export const testEmailAccount = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  await ensureEmailConnectionManager(Number(id), profile);
  const { accountId } = req.params;
  const result = await testAccount(Number(accountId), companyId);
  return res.json(result);
};

export const syncEmailAccount = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const { accountId } = req.params;
  const { limit } = req.body || {};
  const result = await syncAccount(Number(accountId), companyId, Number(limit || 50), Number(id), profile);
  return res.json(result);
};

export const messages = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const { accountId, folder, labelId, searchParam, pageNumber, limit } = req.query;
  const data = await listMessages({
    companyId,
    userId: Number(id),
    profile,
    accountId: accountId ? Number(accountId) : undefined,
    folder: folder ? String(folder) : undefined,
    labelId: labelId ? Number(labelId) : undefined,
    searchParam: searchParam ? String(searchParam) : undefined,
    pageNumber: pageNumber ? String(pageNumber) : undefined,
    limit: limit ? String(limit) : undefined
  });
  return res.json(data);
};

export const show = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const { messageId } = req.params;
  const message = await showMessage(Number(messageId), companyId, Number(id), profile);
  return res.json(message);
};

export const markRead = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const { messageId } = req.params;
  const { read = true } = req.body;
  const message = await updateRead(Number(messageId), companyId, Number(id), profile, Boolean(read));
  return res.json(message);
};

export const star = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const { messageId } = req.params;
  const { starred = true } = req.body;
  const message = await toggleStar(Number(messageId), companyId, Number(id), profile, Boolean(starred));
  return res.json(message);
};

export const addLabels = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const { messageId } = req.params;
  const { labelIds = [] } = req.body;
  const message = await addLabelsToMessage(Number(messageId), companyId, Number(id), profile, labelIds);
  return res.json(message);
};

export const removeMessageLabel = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const { messageId, labelId } = req.params;
  const message = await removeLabelFromMessage(Number(messageId), Number(labelId), companyId, Number(id), profile);
  return res.json(message);
};

export const send = async (req: Request, res: Response): Promise<Response> => {
  const { companyId, id, profile } = req.user;
  const files = Array.isArray(req.files) ? req.files as Express.Multer.File[] : [];
  const attachments = files.map(file => ({
    filename: file.originalname,
    path: file.path,
    contentType: file.mimetype
  }));
  const message = await sendEmail(companyId, {
    ...req.body,
    accountId: Number(req.body.accountId),
    userId: Number(id),
    profile,
    attachments
  });
  return res.status(201).json(message);
};
