import { Op } from "sequelize";
import nodemailer from "nodemailer";
import fs from "fs/promises";
import AppError from "../../errors/AppError";
import EmailAccount from "../../models/EmailAccount";
import EmailAccountQueue from "../../models/EmailAccountQueue";
import EmailAccountUser from "../../models/EmailAccountUser";
import EmailMessage from "../../models/EmailMessage";
import EmailLabel from "../../models/EmailLabel";
import EmailMessageLabel from "../../models/EmailMessageLabel";
import Queue from "../../models/Queue";
import User from "../../models/User";
import UserQueue from "../../models/UserQueue";
import { emitToCompanyNamespace } from "../../libs/socketEmit";
import logger from "../../utils/logger";

const { ImapFlow } = require("imapflow");
const { simpleParser } = require("mailparser");

type Address = { name?: string; address: string };

type AccountData = {
  name: string;
  email: string;
  username: string;
  password?: string;
  imapHost: string;
  imapPort?: number;
  imapSecure?: boolean;
  smtpHost: string;
  smtpPort?: number;
  smtpSecure?: boolean;
  fromName?: string;
  signature?: string;
  syncEnabled?: boolean;
  syncIntervalMinutes?: number;
  userIds?: number[];
  queueIds?: number[];
};

type ListMessagesParams = {
  companyId: number;
  userId: number;
  accountId?: number;
  profile?: string;
  folder?: string;
  labelId?: number;
  searchParam?: string;
  pageNumber?: string | number;
  limit?: string | number;
};

type SendEmailData = {
  accountId: number;
  to: string | string[];
  cc?: string | string[];
  bcc?: string | string[];
  subject: string;
  body: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    path: string;
    contentType?: string;
  }>;
  inReplyTo?: string;
  references?: string;
  userId?: number;
  profile?: string;
};

type LabelData = {
  name: string;
  color?: string;
  parentId?: number | null;
};

const normalizeAddressList = (input: any): Address[] => {
  if (!input) return [];
  if (Array.isArray(input)) {
    return input
      .map(item => {
        if (typeof item === "string") return { address: item.trim() };
        return {
          name: item?.name || "",
          address: String(item?.address || "").trim()
        };
      })
      .filter(item => item.address);
  }
  if (input.value && Array.isArray(input.value)) {
    return normalizeAddressList(input.value);
  }
  if (typeof input === "string") {
    return input
      .split(",")
      .map(address => ({ address: address.trim() }))
      .filter(item => item.address);
  }
  return [];
};

const addressesToString = (input: string | string[] | undefined): string => {
  if (!input) return "";
  return Array.isArray(input) ? input.join(", ") : input;
};

const buildSnippet = (text = "", html = ""): string => {
  const base = text || html.replace(/<[^>]*>/g, " ");
  return base.replace(/\s+/g, " ").trim().slice(0, 220);
};

const headersToObject = (headers: any): Record<string, string> => {
  const rawHeaders: Record<string, string> = {};
  if (!headers || typeof headers.forEach !== "function") return rawHeaders;
  headers.forEach((value: any, key: string) => {
    rawHeaders[key] = Array.isArray(value) ? value.join(", ") : String(value);
  });
  return rawHeaders;
};

const cleanupUploadedAttachments = async (attachments: SendEmailData["attachments"] = []): Promise<void> => {
  await Promise.all(
    attachments.map(async attachment => {
      if (!attachment?.path) return;
      try {
        await fs.unlink(attachment.path);
      } catch {}
    })
  );
};

const getAccount = async (accountId: number, companyId: number): Promise<EmailAccount> => {
  const account = await EmailAccount.findOne({ where: { id: accountId, companyId } });
  if (!account) {
    throw new AppError("Conta de email não encontrada", 404);
  }
  return account;
};

const publicAccount = (account: EmailAccount): any => {
  const data = account.toJSON() as any;
  delete data.password;
  return data;
};

const emitEmailEvent = async (companyId: number, payload: any): Promise<void> => {
  await emitToCompanyNamespace(companyId, `company-${companyId}-email`, payload);
};

const labelInclude = (userId: number): any => ({
  model: EmailMessageLabel,
  as: "messageLabels",
  required: false,
  where: { userId },
  include: [{ model: EmailLabel, as: "label" }]
});

const accountAccessInclude = (): any[] => [
  {
    model: User,
    as: "users",
    attributes: ["id", "name", "email"],
    through: { attributes: [] }
  },
  {
    model: Queue,
    as: "queues",
    attributes: ["id", "name", "color"],
    through: { attributes: [] }
  }
];

const normalizeIds = (items: any): number[] => {
  if (!Array.isArray(items)) return [];
  return [...new Set(items.map(Number).filter(Boolean))];
};

const isAdminProfile = (profile?: string): boolean => profile === "admin";

const getUserQueueIds = async (userId: number): Promise<number[]> => {
  const rows = await UserQueue.findAll({
    attributes: ["queueId"],
    where: { userId }
  });
  return rows.map(row => Number(row.queueId)).filter(Boolean);
};

const getAllowedAccountIds = async (companyId: number, userId: number): Promise<number[]> => {
  const queueIds = await getUserQueueIds(userId);
  const directRows = await EmailAccountUser.findAll({
    attributes: ["emailAccountId"],
    where: { companyId, userId }
  });
  const directIds = directRows.map(row => Number(row.emailAccountId)).filter(Boolean);

  const queueRows = queueIds.length
    ? await EmailAccountQueue.findAll({
      attributes: ["emailAccountId"],
      where: { companyId, queueId: { [Op.in]: queueIds } }
    })
    : [];
  const queueAccountIds = queueRows.map(row => Number(row.emailAccountId)).filter(Boolean);

  return [...new Set([...directIds, ...queueAccountIds])];
};

const canAccessAccount = async (
  accountId: number,
  companyId: number,
  userId: number,
  profile?: string
): Promise<boolean> => {
  if (isAdminProfile(profile)) return true;
  const allowedIds = await getAllowedAccountIds(companyId, userId);
  return allowedIds.includes(Number(accountId));
};

const assertAccountAccess = async (
  accountId: number,
  companyId: number,
  userId: number,
  profile?: string
): Promise<EmailAccount> => {
  const account = await getAccount(accountId, companyId);
  if (!(await canAccessAccount(account.id, companyId, userId, profile))) {
    throw new AppError("Você não possui permissão para esta conta de email", 403);
  }
  return account;
};

const validateAccountAccessIds = async (
  companyId: number,
  userIds: number[],
  queueIds: number[]
): Promise<void> => {
  if (userIds.length) {
    const usersCount = await User.count({
      where: { id: { [Op.in]: userIds }, companyId }
    });
    if (usersCount !== userIds.length) {
      throw new AppError("Um ou mais usuários do email são inválidos", 400);
    }
  }

  if (queueIds.length) {
    const queuesCount = await Queue.count({
      where: { id: { [Op.in]: queueIds }, companyId }
    });
    if (queuesCount !== queueIds.length) {
      throw new AppError("Uma ou mais filas do email são inválidas", 400);
    }
  }
};

const replaceAccountAccess = async (
  accountId: number,
  companyId: number,
  userIdsData: any,
  queueIdsData: any
): Promise<void> => {
  const shouldUpdateUsers = Array.isArray(userIdsData);
  const shouldUpdateQueues = Array.isArray(queueIdsData);
  const userIds = normalizeIds(userIdsData);
  const queueIds = normalizeIds(queueIdsData);

  await validateAccountAccessIds(companyId, userIds, queueIds);

  if (shouldUpdateUsers) {
    await EmailAccountUser.destroy({ where: { emailAccountId: accountId, companyId } });
    if (userIds.length) {
      await EmailAccountUser.bulkCreate(userIds.map(userId => ({
        emailAccountId: accountId,
        userId,
        companyId
      } as any)));
    }
  }

  if (shouldUpdateQueues) {
    await EmailAccountQueue.destroy({ where: { emailAccountId: accountId, companyId } });
    if (queueIds.length) {
      await EmailAccountQueue.bulkCreate(queueIds.map(queueId => ({
        emailAccountId: accountId,
        queueId,
        companyId
      } as any)));
    }
  }
};

const reloadPublicAccount = async (accountId: number, companyId: number): Promise<any> => {
  const account = await EmailAccount.findOne({
    where: { id: accountId, companyId },
    include: accountAccessInclude()
  });
  if (!account) throw new AppError("Conta de email não encontrada", 404);
  return publicAccount(account);
};

const getLabel = async (labelId: number, companyId: number, userId: number): Promise<EmailLabel> => {
  const label = await EmailLabel.findOne({ where: { id: labelId, companyId, userId } });
  if (!label) {
    throw new AppError("Marcador de email não encontrado", 404);
  }
  return label;
};

export const listLabels = async (companyId: number, userId: number): Promise<any[]> => {
  const labels = await EmailLabel.findAll({
    where: { companyId, userId },
    order: [["name", "ASC"]]
  });

  return Promise.all(
    labels.map(async label => {
      const data = label.toJSON() as any;
      data.messagesCount = await EmailMessageLabel.count({
        where: { companyId, userId, emailLabelId: label.id }
      });
      return data;
    })
  );
};

export const createLabel = async (
  companyId: number,
  userId: number,
  data: LabelData
): Promise<any> => {
  const name = String(data.name || "").trim();
  if (!name) {
    throw new AppError("Nome do marcador é obrigatório", 400);
  }

  if (data.parentId) {
    await getLabel(Number(data.parentId), companyId, userId);
  }

  const label = await EmailLabel.create({
    name,
    color: data.color || "#5f6368",
    parentId: data.parentId || null,
    companyId,
    userId
  } as any);

  await emitEmailEvent(companyId, { action: "label-created", label });
  return { ...(label.toJSON() as any), messagesCount: 0 };
};

export const updateLabel = async (
  labelId: number,
  companyId: number,
  userId: number,
  data: Partial<LabelData>
): Promise<any> => {
  const label = await getLabel(labelId, companyId, userId);
  const updateData: any = {};
  if (data.name !== undefined) updateData.name = String(data.name || "").trim();
  if (data.color !== undefined) updateData.color = data.color || "#5f6368";
  if (data.parentId !== undefined) {
    updateData.parentId = data.parentId || null;
    if (updateData.parentId) await getLabel(Number(updateData.parentId), companyId, userId);
  }
  await label.update(updateData);
  await emitEmailEvent(companyId, { action: "label-updated", label });
  return label;
};

export const deleteLabel = async (
  labelId: number,
  companyId: number,
  userId: number
): Promise<void> => {
  const label = await getLabel(labelId, companyId, userId);
  await label.destroy();
  await emitEmailEvent(companyId, { action: "label-deleted", labelId });
};

export const listAccounts = async (
  companyId: number,
  userId: number,
  profile?: string,
  canManageConnections = false
): Promise<any[]> => {
  const where: any = { companyId };
  if (!isAdminProfile(profile) && !canManageConnections) {
    const allowedIds = await getAllowedAccountIds(companyId, userId);
    if (!allowedIds.length) return [];
    where.id = { [Op.in]: allowedIds };
  }

  const accounts = await EmailAccount.findAll({
    where,
    include: accountAccessInclude(),
    order: [["name", "ASC"]]
  });
  return accounts.map(publicAccount);
};

export const createAccount = async (
  companyId: number,
  userId: number,
  data: AccountData
): Promise<any> => {
  if (!data.password) {
    throw new AppError("Senha do email é obrigatória", 400);
  }

  const account = await EmailAccount.create({
    ...data,
    imapPort: Number(data.imapPort || 993),
    imapSecure: data.imapSecure !== false,
    smtpPort: Number(data.smtpPort || 465),
    smtpSecure: data.smtpSecure !== false,
    syncEnabled: data.syncEnabled !== false,
    syncIntervalMinutes: Number(data.syncIntervalMinutes || 5),
    companyId,
    userId
  } as any);

  await replaceAccountAccess(account.id, companyId, data.userIds || [], data.queueIds || []);
  const publicData = await reloadPublicAccount(account.id, companyId);
  await emitEmailEvent(companyId, { action: "account-created", account: publicData });
  return publicData;
};

export const updateAccount = async (
  accountId: number,
  companyId: number,
  data: Partial<AccountData>
): Promise<any> => {
  const account = await getAccount(accountId, companyId);
  const updateData: any = { ...data };

  if (!updateData.password) {
    delete updateData.password;
  }
  if (updateData.imapPort) updateData.imapPort = Number(updateData.imapPort);
  if (updateData.smtpPort) updateData.smtpPort = Number(updateData.smtpPort);
  if (updateData.syncIntervalMinutes) {
    updateData.syncIntervalMinutes = Number(updateData.syncIntervalMinutes);
  }
  delete updateData.userIds;
  delete updateData.queueIds;

  await account.update(updateData);
  await replaceAccountAccess(account.id, companyId, data.userIds, data.queueIds);
  const publicData = await reloadPublicAccount(account.id, companyId);
  await emitEmailEvent(companyId, { action: "account-updated", account: publicData });
  return publicData;
};

export const deleteAccount = async (accountId: number, companyId: number): Promise<void> => {
  const account = await getAccount(accountId, companyId);
  await account.destroy();
  await emitEmailEvent(companyId, { action: "account-deleted", accountId });
};

export const listMessages = async ({
  companyId,
  userId,
  accountId,
  profile,
  folder = "inbox",
  labelId,
  searchParam = "",
  pageNumber = 1,
  limit = 40
}: ListMessagesParams): Promise<any> => {
  const parsedLimit = Math.min(Math.max(Number(limit) || 40, 1), 100);
  const parsedPage = Math.max(Number(pageNumber) || 1, 1);
  const offset = (parsedPage - 1) * parsedLimit;

  const where: any = { companyId };
  let accountScope: any = {};

  if (!isAdminProfile(profile)) {
    const allowedIds = await getAllowedAccountIds(companyId, userId);
    const labels = await listLabels(companyId, userId);
    if (!allowedIds.length || (accountId && !allowedIds.includes(Number(accountId)))) {
      return {
        records: [],
        count: 0,
        hasMore: false,
        page: parsedPage,
        counts: { unread: 0, inbox: 0, sent: 0, starred: 0 },
        labels
      };
    }
    accountScope = { accountId: { [Op.in]: allowedIds } };
    where.accountId = accountId ? Number(accountId) : accountScope.accountId;
  } else if (accountId) {
    where.accountId = accountId;
    accountScope = { accountId };
  }

  if (folder === "label" && labelId) {
    await getLabel(Number(labelId), companyId, userId);
    const labelRows = await EmailMessageLabel.findAll({
      attributes: ["emailMessageId"],
      where: { companyId, userId, emailLabelId: Number(labelId) }
    });
    const messageIds = labelRows.map(row => row.emailMessageId);
    where.id = messageIds.length ? { [Op.in]: messageIds } : { [Op.in]: [-1] };
  } else if (folder === "starred") {
    where.starred = true;
  } else if (folder === "sent") {
    where.direction = "outbound";
  } else if (folder === "unread") {
    where.read = false;
    where.direction = "inbound";
  } else if (folder !== "all") {
    where.mailbox = "INBOX";
    where.direction = "inbound";
  }

  const search = String(searchParam || "").trim();
  if (search) {
    where[Op.or] = [
      { subject: { [Op.iLike]: `%${search}%` } },
      { fromName: { [Op.iLike]: `%${search}%` } },
      { fromEmail: { [Op.iLike]: `%${search}%` } },
      { text: { [Op.iLike]: `%${search}%` } }
    ];
  }

  const { count, rows } = await EmailMessage.findAndCountAll({
    where,
    include: [
      { model: EmailAccount, as: "account", attributes: ["id", "name", "email"] },
      labelInclude(userId)
    ],
    limit: parsedLimit,
    offset,
    distinct: true,
    order: [["sentAt", "DESC"], ["createdAt", "DESC"]]
  });

  const [unread, inbox, sent, starred] = await Promise.all([
    EmailMessage.count({ where: { companyId, ...accountScope, read: false, direction: "inbound" } }),
    EmailMessage.count({ where: { companyId, ...accountScope, mailbox: "INBOX", direction: "inbound" } }),
    EmailMessage.count({ where: { companyId, ...accountScope, direction: "outbound" } }),
    EmailMessage.count({ where: { companyId, ...accountScope, starred: true } })
  ]);

  const labels = await listLabels(companyId, userId);

  return {
    records: rows,
    count,
    hasMore: count > offset + rows.length,
    page: parsedPage,
    counts: { unread, inbox, sent, starred },
    labels
  };
};

const getMessage = async (
  messageId: number,
  companyId: number,
  userId: number,
  profile?: string
): Promise<EmailMessage> => {
  const message = await EmailMessage.findOne({
    where: { id: messageId, companyId },
    include: [
      { model: EmailAccount, as: "account", attributes: ["id", "name", "email"] },
      labelInclude(userId)
    ]
  });
  if (!message) {
    throw new AppError("Mensagem de email não encontrada", 404);
  }
  if (!(await canAccessAccount(message.accountId, companyId, userId, profile))) {
    throw new AppError("Você não possui permissão para esta mensagem de email", 403);
  }
  return message;
};

export const showMessage = async (
  messageId: number,
  companyId: number,
  userId: number,
  profile?: string
): Promise<EmailMessage> => {
  const message = await getMessage(messageId, companyId, userId, profile);
  if (!message.read) {
    await message.update({ read: true });
    await emitEmailEvent(companyId, { action: "message-updated", message });
  }
  return message;
};

export const updateRead = async (
  messageId: number,
  companyId: number,
  userId: number,
  profile: string,
  read: boolean
): Promise<EmailMessage> => {
  const message = await getMessage(messageId, companyId, userId, profile);
  await message.update({ read });
  await emitEmailEvent(companyId, { action: "message-updated", message });
  return message;
};

export const toggleStar = async (
  messageId: number,
  companyId: number,
  userId: number,
  profile: string,
  starred: boolean
): Promise<EmailMessage> => {
  const message = await getMessage(messageId, companyId, userId, profile);
  await message.update({ starred });
  await emitEmailEvent(companyId, { action: "message-updated", message });
  return message;
};

export const addLabelsToMessage = async (
  messageId: number,
  companyId: number,
  userId: number,
  profile: string,
  labelIds: number[]
): Promise<EmailMessage> => {
  const message = await getMessage(messageId, companyId, userId, profile);
  const uniqueIds = [...new Set(labelIds.map(Number).filter(Boolean))];
  if (!uniqueIds.length) {
    throw new AppError("Selecione ao menos um marcador", 400);
  }

  const labels = await EmailLabel.findAll({
    where: { id: { [Op.in]: uniqueIds }, companyId, userId }
  });
  if (labels.length !== uniqueIds.length) {
    throw new AppError("Um ou mais marcadores são inválidos", 400);
  }

  for (const label of labels) {
    await EmailMessageLabel.findOrCreate({
      where: {
        emailMessageId: message.id,
        emailLabelId: label.id,
        userId
      },
      defaults: {
        emailMessageId: message.id,
        emailLabelId: label.id,
        companyId,
        userId
      } as any
    });
  }

  const updated = await getMessage(messageId, companyId, userId, profile);
  await emitEmailEvent(companyId, { action: "message-labeled", message: updated, labelIds: uniqueIds });
  return updated;
};

export const removeLabelFromMessage = async (
  messageId: number,
  labelId: number,
  companyId: number,
  userId: number,
  profile: string
): Promise<EmailMessage> => {
  await getMessage(messageId, companyId, userId, profile);
  await getLabel(labelId, companyId, userId);
  await EmailMessageLabel.destroy({
    where: { emailMessageId: messageId, emailLabelId: labelId, companyId, userId }
  });
  const updated = await getMessage(messageId, companyId, userId, profile);
  await emitEmailEvent(companyId, { action: "message-unlabeled", message: updated, labelId });
  return updated;
};

export const testAccount = async (accountId: number, companyId: number): Promise<any> => {
  const account = await getAccount(accountId, companyId);
  const client = new ImapFlow({
    host: account.imapHost,
    port: account.imapPort,
    secure: account.imapSecure,
    auth: {
      user: account.username,
      pass: account.password
    }
  });

  try {
    await client.connect();
    await client.logout();

    const transporter = nodemailer.createTransport({
      host: account.smtpHost,
      port: account.smtpPort,
      secure: account.smtpSecure,
      auth: {
        user: account.username,
        pass: account.password
      }
    });
    await transporter.verify();

    await account.update({ status: "CONNECTED", lastError: null });
    await emitEmailEvent(companyId, { action: "account-updated", account: publicAccount(account) });
    return { ok: true, account: publicAccount(account) };
  } catch (err: any) {
    const message = err?.message || "Falha ao testar IMAP/SMTP";
    await account.update({ status: "ERROR", lastError: message });
    await emitEmailEvent(companyId, { action: "account-updated", account: publicAccount(account) });
    throw new AppError(message, 400);
  }
};

export const syncAccount = async (
  accountId: number,
  companyId: number,
  limit = 50,
  userId?: number,
  profile?: string
): Promise<any> => {
  const account = userId
    ? await assertAccountAccess(accountId, companyId, userId, profile)
    : await getAccount(accountId, companyId);
  await account.update({ status: "SYNCING", lastError: null });
  await emitEmailEvent(companyId, { action: "sync-started", account: publicAccount(account) });

  const client = new ImapFlow({
    host: account.imapHost,
    port: account.imapPort,
    secure: account.imapSecure,
    auth: {
      user: account.username,
      pass: account.password
    }
  });

  let imported = 0;
  let updated = 0;
  let maxUid = account.lastUid || 0;

  try {
    await client.connect();
    const mailbox = await client.mailboxOpen("INBOX");
    const uidNext = Number(mailbox.uidNext || 1);
    const firstUid = account.lastUid > 0 ? account.lastUid + 1 : Math.max(uidNext - limit, 1);

    if (firstUid < uidNext) {
      for await (const msg of client.fetch(
        `${firstUid}:*`,
        { uid: true, flags: true, source: true, envelope: true, internalDate: true },
        { uid: true }
      )) {
        const parsed = await simpleParser(msg.source);
        const from: Address = normalizeAddressList(parsed.from)[0] || { name: "", address: "" };
        const to = normalizeAddressList(parsed.to);
        const cc = normalizeAddressList(parsed.cc);
        const flags = msg.flags || new Set();
        const uid = Number(msg.uid || 0);
        maxUid = Math.max(maxUid, uid);

        const payload = {
          accountId: account.id,
          companyId,
          uid,
          messageId: parsed.messageId || msg.envelope?.messageId || null,
          threadId: parsed.inReplyTo || parsed.messageId || msg.envelope?.messageId || null,
          mailbox: "INBOX",
          fromName: from.name || "",
          fromEmail: from.address || "",
          to,
          cc,
          bcc: normalizeAddressList(parsed.bcc),
          subject: parsed.subject || "",
          text: parsed.text || "",
          html: parsed.html || "",
          snippet: buildSnippet(parsed.text, parsed.html),
          sentAt: parsed.date || msg.internalDate || new Date(),
          read: typeof flags.has === "function" ? flags.has("\\Seen") : false,
          starred: typeof flags.has === "function" ? flags.has("\\Flagged") : false,
          important: false,
          direction: "inbound",
          status: "received",
          labels: [],
          inReplyTo: parsed.inReplyTo || "",
          references: Array.isArray(parsed.references) ? parsed.references.join(" ") : (parsed.references || ""),
          rawHeaders: headersToObject(parsed.headers)
        };

        const [record, created] = await EmailMessage.findOrCreate({
          where: { accountId: account.id, mailbox: "INBOX", uid },
          defaults: payload as any
        });

        if (created) {
          imported += 1;
          await emitEmailEvent(companyId, { action: "message-created", message: record });
        } else {
          await record.update({
            read: payload.read,
            starred: payload.starred,
            sentAt: payload.sentAt
          });
          updated += 1;
        }
      }
    }

    await client.logout();
    await account.update({
      status: "CONNECTED",
      lastError: null,
      lastSyncAt: new Date(),
      lastUid: maxUid
    });
    await emitEmailEvent(companyId, {
      action: "sync-finished",
      account: publicAccount(account),
      imported,
      updated
    });
    return { imported, updated, lastUid: maxUid, account: publicAccount(account) };
  } catch (err: any) {
    try {
      await client.logout();
    } catch {}
    const message = err?.message || "Falha ao sincronizar email";
    await account.update({ status: "ERROR", lastError: message });
    await emitEmailEvent(companyId, { action: "sync-error", account: publicAccount(account), error: message });
    logger.warn(`[EmailSync] account=${account.id} company=${companyId} error=${message}`);
    throw new AppError(message, 400);
  }
};

export const syncAllDueAccounts = async (): Promise<void> => {
  const accounts = await EmailAccount.findAll({
    where: {
      syncEnabled: true,
      status: { [Op.ne]: "SYNCING" }
    }
  });

  const now = Date.now();
  for (const account of accounts) {
    const intervalMs = Math.max(account.syncIntervalMinutes || 5, 1) * 60 * 1000;
    const last = account.lastSyncAt ? new Date(account.lastSyncAt).getTime() : 0;
    if (last && now - last < intervalMs) continue;

    try {
      await syncAccount(account.id, account.companyId, 50);
    } catch (err: any) {
      logger.warn(`[EmailSyncScheduler] ${err?.message || err}`);
    }
  }
};

export const sendEmail = async (
  companyId: number,
  data: SendEmailData
): Promise<EmailMessage> => {
  if (!data.userId) {
    throw new AppError("Usuário do envio de email não informado", 400);
  }
  const account = await assertAccountAccess(data.accountId, companyId, data.userId, data.profile);
  const body = data.body || "";
  const html = data.html || `${body.replace(/\n/g, "<br>")}${account.signature ? `<br><br>${account.signature}` : ""}`;
  const attachments = (data.attachments || [])
    .filter(attachment => attachment?.path)
    .map(attachment => ({
      filename: attachment.filename,
      path: attachment.path,
      contentType: attachment.contentType
    }));

  const transporter = nodemailer.createTransport({
    host: account.smtpHost,
    port: account.smtpPort,
    secure: account.smtpSecure,
    auth: {
      user: account.username,
      pass: account.password
    }
  });

  let info: any;
  try {
    info = await transporter.sendMail({
      from: account.fromName ? `"${account.fromName}" <${account.email}>` : account.email,
      to: addressesToString(data.to),
      cc: addressesToString(data.cc),
      bcc: addressesToString(data.bcc),
      subject: data.subject || "",
      text: body,
      html,
      attachments,
      inReplyTo: data.inReplyTo,
      references: data.references
    });
  } finally {
    await cleanupUploadedAttachments(data.attachments);
  }

  const message = await EmailMessage.create({
    accountId: account.id,
    companyId,
    userId: data.userId,
    messageId: info.messageId,
    threadId: data.inReplyTo || info.messageId,
    mailbox: "SENT",
    fromName: account.fromName || account.name,
    fromEmail: account.email,
    to: normalizeAddressList(data.to),
    cc: normalizeAddressList(data.cc),
    bcc: normalizeAddressList(data.bcc),
    subject: data.subject || "",
    text: body,
    html,
    snippet: buildSnippet(body, html),
    sentAt: new Date(),
    read: true,
    starred: false,
    important: false,
    direction: "outbound",
    status: "sent",
    labels: ["sent"],
    inReplyTo: data.inReplyTo || "",
    references: data.references || "",
    rawHeaders: {}
  } as any);

  await emitEmailEvent(companyId, { action: "message-created", message });
  return message;
};
