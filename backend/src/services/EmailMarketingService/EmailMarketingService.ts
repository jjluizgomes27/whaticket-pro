import { Op } from "sequelize";
import moment from "moment";
import AppError from "../../errors/AppError";
import Contact from "../../models/Contact";
import ContactTag from "../../models/ContactTag";
import EmailAccount from "../../models/EmailAccount";
import EmailMarketingCampaign from "../../models/EmailMarketingCampaign";
import EmailMarketingRecipient from "../../models/EmailMarketingRecipient";
import Queue from "../../models/Queue";
import Tag from "../../models/Tag";
import User from "../../models/User";
import UserQueue from "../../models/UserQueue";
import { emitToCompanyNamespace } from "../../libs/socketEmit";
import { hasPermission } from "../../helpers/PermissionAdapter";
import { listAccounts, sendEmail } from "../EmailService/EmailService";
import logger from "../../utils/logger";

type CampaignInput = {
  name: string;
  subject: string;
  preheader?: string;
  bodyText?: string;
  html?: string;
  imageUrl?: string;
  imageName?: string;
  status?: string;
  scheduledAt?: string | Date | null;
  emailsPerHour?: number;
  onlyActiveContacts?: boolean;
  tagIds?: number[];
  metadata?: Record<string, any>;
  accountId: number;
  userId?: number | null;
  queueId?: number | null;
};

type CurrentUser = {
  id: number;
  companyId: number;
  profile?: string;
};

type ListParams = {
  companyId: number;
  userId: number;
  profile?: string;
  searchParam?: string;
  pageNumber?: string | number;
};

type AudienceParams = {
  companyId: number;
  tagIds?: number[];
  onlyActiveContacts?: boolean;
  limit?: number;
};

const CAMPAIGN_INCLUDE = [
  { model: EmailAccount, as: "account", attributes: ["id", "name", "email", "fromName"] },
  { model: User, as: "user", attributes: ["id", "name", "email", "profile"] },
  { model: Queue, as: "queue", attributes: ["id", "name", "color"] }
];

const VALID_STATUSES = ["INATIVA", "PROGRAMADA", "EM_ANDAMENTO", "PAUSADA", "CANCELADA", "FINALIZADA"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEFAULT_SUPPRESSION_TAGS = [
  "DNC",
  "OPT-OUT",
  "OPTOUT",
  "STOP",
  "SAIR",
  "CANCELAR",
  "REMOVER",
  "DESCADASTRAR",
  "UNSUBSCRIBE",
  "EMAIL-OPTOUT"
];

const isAdminLike = (user?: User | null): boolean => {
  if (!user) return false;
  return user.super === true || user.profile === "admin" || user.profile === "super";
};

const canManageAll = (user?: User | null): boolean => {
  if (isAdminLike(user)) return true;
  return hasPermission(user, "email-marketing.manage-all");
};

const normalizeIds = (value: any): number[] => {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(Number).filter(Boolean))];
};

const normalizeEmail = (email = ""): string => String(email || "").trim().toLowerCase();

const isValidEmail = (email = ""): boolean => EMAIL_REGEX.test(normalizeEmail(email));

const getFullUser = async (userId: number): Promise<User> => {
  const user = await User.findByPk(userId);
  if (!user) throw new AppError("Usuario nao encontrado", 404);
  return user;
};

const getUserQueueIds = async (userId: number): Promise<number[]> => {
  const rows = await UserQueue.findAll({
    attributes: ["queueId"],
    where: { userId }
  });
  return rows.map(row => Number(row.queueId)).filter(Boolean);
};

const buildScopedWhere = async (
  companyId: number,
  currentUserId: number,
  profile?: string
): Promise<any> => {
  const user = await getFullUser(currentUserId);
  const where: any = { companyId };

  if (profile === "admin" || canManageAll(user)) {
    return where;
  }

  const queueIds = await getUserQueueIds(currentUserId);
  where[Op.or] = [
    { userId: currentUserId },
    queueIds.length ? { queueId: { [Op.in]: queueIds } } : { queueId: null }
  ];
  return where;
};

const emitEmailMarketingEvent = async (companyId: number, payload: any): Promise<void> => {
  await emitToCompanyNamespace(companyId, `company-${companyId}-email-marketing`, payload);
};

const publicCampaign = (campaign: EmailMarketingCampaign): any => campaign.toJSON();

const ensureAccountAccess = async (
  companyId: number,
  userId: number,
  profile: string | undefined,
  accountId: number
): Promise<void> => {
  const accounts = await listAccounts(companyId, userId, profile);
  if (!accounts.some(account => Number(account.id) === Number(accountId))) {
    throw new AppError("Voce nao possui permissao para usar esta conta de email", 403);
  }
};

const assertCompanyRecord = async (model: any, id: number | null | undefined, companyId: number, label: string): Promise<void> => {
  if (!id) return;
  const count = await model.count({ where: { id, companyId } });
  if (!count) throw new AppError(`${label} invalido`, 400);
};

const validateInput = async (
  data: CampaignInput,
  currentUser: CurrentUser,
  fullUser: User,
  existing?: EmailMarketingCampaign
): Promise<any> => {
  const updateData: any = {};
  const name = String(data.name ?? existing?.name ?? "").trim();
  const subject = String(data.subject ?? existing?.subject ?? "").trim();
  const accountId = Number(data.accountId ?? existing?.accountId);

  if (!name) throw new AppError("Nome da campanha e obrigatorio", 400);
  if (!subject) throw new AppError("Assunto do email e obrigatorio", 400);
  if (!accountId) throw new AppError("Conta de email e obrigatoria", 400);

  await ensureAccountAccess(currentUser.companyId, currentUser.id, currentUser.profile, accountId);
  await assertCompanyRecord(EmailAccount, accountId, currentUser.companyId, "Conta de email");

  const requestedUserId = data.userId === undefined ? existing?.userId || currentUser.id : Number(data.userId || currentUser.id);
  const requestedQueueId = data.queueId === undefined ? existing?.queueId || null : Number(data.queueId || 0) || null;

  if (!canManageAll(fullUser)) {
    updateData.userId = currentUser.id;
    if (requestedQueueId) {
      const queueIds = await getUserQueueIds(currentUser.id);
      if (!queueIds.includes(requestedQueueId)) {
        throw new AppError("Voce nao possui permissao para este setor", 403);
      }
    }
  } else {
    updateData.userId = requestedUserId || currentUser.id;
  }

  if (requestedQueueId) {
    await assertCompanyRecord(Queue, requestedQueueId, currentUser.companyId, "Setor");
  }

  const status = String(data.status || existing?.status || "INATIVA").toUpperCase();
  if (!VALID_STATUSES.includes(status)) throw new AppError("Status de campanha invalido", 400);

  const emailsPerHour = Math.min(Math.max(Number(data.emailsPerHour || existing?.emailsPerHour || 120), 1), 5000);
  const tagIds = normalizeIds(data.tagIds === undefined ? existing?.tagIds || [] : data.tagIds);
  if (tagIds.length) {
    const tagsCount = await Tag.count({
      where: { id: { [Op.in]: tagIds }, companyId: currentUser.companyId }
    });
    if (tagsCount !== tagIds.length) throw new AppError("Uma ou mais tags sao invalidas", 400);
  }

  return {
    ...updateData,
    name,
    subject,
    preheader: data.preheader ?? existing?.preheader ?? "",
    bodyText: data.bodyText ?? existing?.bodyText ?? "",
    html: data.html ?? existing?.html ?? "",
    imageUrl: data.imageUrl ?? existing?.imageUrl ?? "",
    imageName: data.imageName ?? existing?.imageName ?? "",
    status,
    scheduledAt: data.scheduledAt === undefined ? existing?.scheduledAt || null : data.scheduledAt || null,
    emailsPerHour,
    onlyActiveContacts: data.onlyActiveContacts === undefined ? existing?.onlyActiveContacts ?? true : data.onlyActiveContacts !== false,
    tagIds,
    metadata: data.metadata ?? existing?.metadata ?? {},
    accountId,
    queueId: requestedQueueId,
    companyId: currentUser.companyId
  };
};

const formatContactDate = (value: any): string => {
  if (!value) return "";
  const date = moment(value);
  return date.isValid() ? date.format("DD/MM/YYYY") : String(value);
};

export const replaceEmailMarketingVariables = (input = "", contact: any = {}): string => {
  let output = String(input || "");
  const name = contact?.name || "";
  const firstName = String(name).trim().split(/\s+/)[0] || name;
  const now = moment();
  const replacements: Record<string, string> = {
    nome: name,
    "primeiro-nome": firstName,
    email: contact?.email || "",
    numero: contact?.number || "",
    cidade: contact?.city || "",
    segmento: contact?.segment || "",
    situacao: contact?.situation || "",
    fantasia: contact?.fantasyName || "",
    "cnpj-cpf": contact?.cpfCnpj || "",
    "codigo-representante": contact?.representativeCode || "",
    "data-fundacao": formatContactDate(contact?.foundationDate),
    "limite-credito": contact?.creditLimit || "",
    data: now.format("DD/MM/YYYY"),
    hora: now.format("HH:mm:ss"),
    "data-hora": now.format("DD/MM/YYYY HH:mm:ss"),
    saudacao: now.hour() < 12 ? "Bom dia" : now.hour() < 18 ? "Boa tarde" : "Boa noite",
    "periodo-dia": now.hour() < 12 ? "manha" : now.hour() < 18 ? "tarde" : "noite"
  };

  if (contact && typeof contact === "object") {
    Object.keys(contact).forEach(key => {
      const value = contact[key];
      if (value === null || value === undefined) return;
      if (["string", "number", "boolean"].includes(typeof value)) {
        replacements[key] = String(value);
      }
    });
  }

  Object.entries(replacements).forEach(([key, value]) => {
    const escaped = key.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
    output = output.replace(new RegExp(`\\{${escaped}\\}`, "g"), value || "");
  });

  return output;
};

const stripHtml = (html = ""): string => String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

const imageBlock = (imageUrl = "", imageName = ""): string => {
  if (!imageUrl) return "";
  return `
    <tr>
      <td style="padding:0">
        <img src="${imageUrl}" alt="${imageName || "Imagem da campanha"}" style="display:block;width:100%;max-width:680px;border:0;border-radius:16px 16px 0 0" />
      </td>
    </tr>
  `;
};

export const buildEmailMarketingHtml = (campaign: EmailMarketingCampaign, contact: any = {}): string => {
  const rawHtml = replaceEmailMarketingVariables(campaign.html || "", contact);
  const imageUrl = replaceEmailMarketingVariables(campaign.imageUrl || "", contact);
  const preheader = replaceEmailMarketingVariables(campaign.preheader || "", contact);

  if (/<html[\s>]/i.test(rawHtml)) {
    const hidden = preheader
      ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>`
      : "";
    return rawHtml.replace(/<body([^>]*)>/i, `<body$1>${hidden}`);
  }

  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
  </head>
  <body style="margin:0;padding:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#172033">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f4f7fb;padding:28px 12px">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:680px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e6ebf2">
            ${imageBlock(imageUrl, campaign.imageName)}
            <tr>
              <td style="padding:32px;font-size:16px;line-height:1.62;color:#172033">
                ${rawHtml || replaceEmailMarketingVariables(campaign.bodyText || "", contact).replace(/\n/g, "<br>")}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

const getSuppressedContactIds = async (companyId: number, contactIds: number[]): Promise<Set<number>> => {
  if (!contactIds.length) return new Set();
  const tags = await Tag.findAll({ where: { companyId } });
  const suppressionNames = DEFAULT_SUPPRESSION_TAGS.map(name => name.toLowerCase());
  const suppressionTagIds = tags
    .filter(tag => suppressionNames.includes(String(tag.name || "").toLowerCase()))
    .map(tag => tag.id);
  if (!suppressionTagIds.length) return new Set();

  const rows = await ContactTag.findAll({
    where: {
      contactId: { [Op.in]: contactIds },
      tagId: { [Op.in]: suppressionTagIds }
    }
  });
  return new Set(rows.map(row => Number(row.contactId)));
};

export const getEmailMarketingAudience = async ({
  companyId,
  tagIds = [],
  onlyActiveContacts = true,
  limit
}: AudienceParams): Promise<Contact[]> => {
  const where: any = {
    companyId,
    email: { [Op.ne]: "" }
  };
  if (onlyActiveContacts) where.active = true;

  const normalizedTagIds = normalizeIds(tagIds);
  if (normalizedTagIds.length) {
    const contactTags = await ContactTag.findAll({
      attributes: ["contactId"],
      where: { tagId: { [Op.in]: normalizedTagIds } }
    });
    const contactIds = [...new Set(contactTags.map(row => Number(row.contactId)).filter(Boolean))];
    if (!contactIds.length) return [];
    where.id = { [Op.in]: contactIds };
  }

  const contacts = await Contact.findAll({
    where,
    order: [["name", "ASC"]],
    limit: limit ? Number(limit) : undefined
  });

  const suppressionIds = await getSuppressedContactIds(companyId, contacts.map(contact => contact.id));
  const byEmail = new Map<string, Contact>();
  contacts.forEach(contact => {
    const email = normalizeEmail(contact.email);
    if (!isValidEmail(email)) return;
    if (suppressionIds.has(contact.id)) return;
    if (!byEmail.has(email)) byEmail.set(email, contact);
  });

  return Array.from(byEmail.values());
};

export const previewAudience = async (params: AudienceParams): Promise<any> => {
  const contacts = await getEmailMarketingAudience(params);
  return {
    count: contacts.length,
    sample: contacts.slice(0, 8).map(contact => ({
      id: contact.id,
      name: contact.name,
      email: contact.email,
      number: contact.number,
      city: contact.city,
      segment: contact.segment
    }))
  };
};

const rebuildRecipients = async (campaign: EmailMarketingCampaign): Promise<void> => {
  const existingActive = await EmailMarketingRecipient.count({
    where: {
      campaignId: campaign.id,
      status: { [Op.in]: ["processing", "sent"] }
    }
  });
  if (existingActive) return;

  await EmailMarketingRecipient.destroy({ where: { campaignId: campaign.id } });
  const contacts = await getEmailMarketingAudience({
    companyId: campaign.companyId,
    tagIds: campaign.tagIds || [],
    onlyActiveContacts: campaign.onlyActiveContacts
  });

  const rows = contacts.map(contact => ({
    campaignId: campaign.id,
    companyId: campaign.companyId,
    contactId: contact.id,
    email: normalizeEmail(contact.email),
    name: contact.name || contact.email,
    status: "pending",
    attempts: 0
  }));

  if (rows.length) {
    await EmailMarketingRecipient.bulkCreate(rows as any[], { ignoreDuplicates: true });
  }
  await refreshEmailMarketingCounters(campaign.id);
};

export const refreshEmailMarketingCounters = async (campaignId: number): Promise<EmailMarketingCampaign> => {
  const campaign = await EmailMarketingCampaign.findByPk(campaignId);
  if (!campaign) throw new AppError("Campanha de email nao encontrada", 404);

  const [totalRecipients, sentCount, failedCount, skippedCount] = await Promise.all([
    EmailMarketingRecipient.count({ where: { campaignId } }),
    EmailMarketingRecipient.count({ where: { campaignId, status: "sent" } }),
    EmailMarketingRecipient.count({ where: { campaignId, status: "failed" } }),
    EmailMarketingRecipient.count({ where: { campaignId, status: "skipped" } })
  ]);

  await campaign.update({ totalRecipients, sentCount, failedCount, skippedCount });
  return campaign.reload({ include: CAMPAIGN_INCLUDE });
};

export const listEmailMarketingCampaigns = async ({
  companyId,
  userId,
  profile,
  searchParam = "",
  pageNumber = 1
}: ListParams): Promise<any> => {
  const limit = 20;
  const offset = (Number(pageNumber) - 1) * limit;
  const where = await buildScopedWhere(companyId, userId, profile);
  const search = String(searchParam || "").trim();
  if (search) {
    where[Op.and] = [
      ...(where[Op.and] || []),
      {
        [Op.or]: [
          { name: { [Op.iLike]: `%${search}%` } },
          { subject: { [Op.iLike]: `%${search}%` } },
          { status: { [Op.iLike]: `%${search}%` } }
        ]
      }
    ];
  }

  const { rows, count } = await EmailMarketingCampaign.findAndCountAll({
    where,
    include: CAMPAIGN_INCLUDE,
    limit,
    offset,
    distinct: true,
    order: [["createdAt", "DESC"]]
  });

  return {
    records: rows.map(publicCampaign),
    count,
    hasMore: count > offset + rows.length
  };
};

export const showEmailMarketingCampaign = async (
  id: number,
  currentUser: CurrentUser
): Promise<EmailMarketingCampaign> => {
  const where = await buildScopedWhere(currentUser.companyId, currentUser.id, currentUser.profile);
  where.id = id;
  const campaign = await EmailMarketingCampaign.findOne({
    where,
    include: CAMPAIGN_INCLUDE
  });
  if (!campaign) throw new AppError("Campanha de email nao encontrada", 404);
  return campaign;
};

export const createEmailMarketingCampaign = async (
  data: CampaignInput,
  currentUser: CurrentUser
): Promise<EmailMarketingCampaign> => {
  const fullUser = await getFullUser(currentUser.id);
  const payload = await validateInput(data, currentUser, fullUser);
  const campaign = await EmailMarketingCampaign.create(payload as any);
  if (campaign.status === "PROGRAMADA") {
    await rebuildRecipients(campaign);
  }
  const record = await campaign.reload({ include: CAMPAIGN_INCLUDE });
  await emitEmailMarketingEvent(currentUser.companyId, { action: "create", record });
  return record;
};

export const updateEmailMarketingCampaign = async (
  id: number,
  data: CampaignInput,
  currentUser: CurrentUser
): Promise<EmailMarketingCampaign> => {
  const fullUser = await getFullUser(currentUser.id);
  const campaign = await showEmailMarketingCampaign(id, currentUser);
  if (campaign.status === "EM_ANDAMENTO" && !canManageAll(fullUser)) {
    throw new AppError("Campanha em andamento so pode ser alterada por administrador", 403);
  }

  const payload = await validateInput(data, currentUser, fullUser, campaign);
  await campaign.update(payload);
  if (campaign.status === "PROGRAMADA" || payload.status === "PROGRAMADA") {
    await rebuildRecipients(campaign);
  }
  const record = await refreshEmailMarketingCounters(campaign.id);
  await emitEmailMarketingEvent(currentUser.companyId, { action: "update", record });
  return record;
};

export const deleteEmailMarketingCampaign = async (
  id: number,
  currentUser: CurrentUser
): Promise<void> => {
  const campaign = await showEmailMarketingCampaign(id, currentUser);
  await campaign.destroy();
  await emitEmailMarketingEvent(currentUser.companyId, { action: "delete", id });
};

export const setEmailMarketingStatus = async (
  id: number,
  status: "PROGRAMADA" | "PAUSADA" | "CANCELADA" | "EM_ANDAMENTO",
  currentUser: CurrentUser
): Promise<EmailMarketingCampaign> => {
  const campaign = await showEmailMarketingCampaign(id, currentUser);
  const updateData: any = { status };
  if (status === "PROGRAMADA" && !campaign.scheduledAt) updateData.scheduledAt = new Date();
  if (status === "CANCELADA") updateData.completedAt = new Date();
  await campaign.update(updateData);
  if (status === "PROGRAMADA" || status === "EM_ANDAMENTO") await rebuildRecipients(campaign);
  const record = await refreshEmailMarketingCounters(campaign.id);
  await emitEmailMarketingEvent(currentUser.companyId, { action: "update", record });
  return record;
};

export const listEmailMarketingRecipients = async (
  campaignId: number,
  currentUser: CurrentUser,
  params: { status?: string; pageNumber?: string | number; searchParam?: string }
): Promise<any> => {
  await showEmailMarketingCampaign(campaignId, currentUser);
  const limit = 50;
  const offset = (Number(params.pageNumber || 1) - 1) * limit;
  const where: any = { campaignId, companyId: currentUser.companyId };
  if (params.status) where.status = params.status;
  const search = String(params.searchParam || "").trim();
  if (search) {
    where[Op.or] = [
      { email: { [Op.iLike]: `%${search}%` } },
      { name: { [Op.iLike]: `%${search}%` } }
    ];
  }

  const { rows, count } = await EmailMarketingRecipient.findAndCountAll({
    where,
    include: [{ model: Contact, as: "contact", attributes: ["id", "name", "email", "number"] }],
    limit,
    offset,
    order: [["id", "ASC"]]
  });

  return {
    records: rows,
    count,
    hasMore: count > offset + rows.length
  };
};

export const emailMarketingSummary = async (currentUser: CurrentUser): Promise<any> => {
  const where = await buildScopedWhere(currentUser.companyId, currentUser.id, currentUser.profile);
  const campaigns = await EmailMarketingCampaign.findAll({ where });
  const totals = campaigns.reduce((acc, campaign) => {
    acc.total += 1;
    acc.sent += Number(campaign.sentCount || 0);
    acc.failed += Number(campaign.failedCount || 0);
    acc.recipients += Number(campaign.totalRecipients || 0);
    acc[campaign.status] = (acc[campaign.status] || 0) + 1;
    return acc;
  }, { total: 0, sent: 0, failed: 0, recipients: 0 } as any);

  return {
    totals,
    byStatus: VALID_STATUSES.map(status => ({ status, count: totals[status] || 0 })),
    recent: campaigns
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 6)
  };
};

const finalizeCampaignIfDone = async (campaign: EmailMarketingCampaign): Promise<void> => {
  const pending = await EmailMarketingRecipient.count({
    where: {
      campaignId: campaign.id,
      status: { [Op.in]: ["pending", "processing"] }
    }
  });
  if (pending === 0 && ["PROGRAMADA", "EM_ANDAMENTO"].includes(campaign.status)) {
    await campaign.update({ status: "FINALIZADA", completedAt: new Date() });
  }
  await refreshEmailMarketingCounters(campaign.id);
};

const getLastSentAt = async (campaignId: number): Promise<Date | null> => {
  const last = await EmailMarketingRecipient.findOne({
    where: {
      campaignId,
      status: "sent",
      sentAt: { [Op.ne]: null }
    },
    order: [["sentAt", "DESC"]]
  });
  return last?.sentAt || null;
};

export const processEmailMarketingCampaign = async (campaign: EmailMarketingCampaign): Promise<void> => {
  if (campaign.status === "PROGRAMADA") {
    await campaign.update({ status: "EM_ANDAMENTO", startedAt: campaign.startedAt || new Date(), lastError: null });
  }

  await rebuildRecipients(campaign);
  await campaign.reload({ include: CAMPAIGN_INCLUDE });

  const pendingCount = await EmailMarketingRecipient.count({
    where: { campaignId: campaign.id, status: "pending" }
  });
  if (!pendingCount) {
    await finalizeCampaignIfDone(campaign);
    return;
  }

  const emailsPerHour = Math.min(Math.max(Number(campaign.emailsPerHour || 120), 1), 5000);
  const hourStart = moment().startOf("hour").toDate();
  const sentThisHour = await EmailMarketingRecipient.count({
    where: {
      campaignId: campaign.id,
      status: "sent",
      sentAt: { [Op.gte]: hourStart }
    }
  });
  const remainingThisHour = emailsPerHour - sentThisHour;
  if (remainingThisHour <= 0) return;

  if (emailsPerHour < 60) {
    const lastSentAt = await getLastSentAt(campaign.id);
    const minIntervalMs = Math.ceil(3600 / emailsPerHour) * 1000;
    if (lastSentAt && Date.now() - new Date(lastSentAt).getTime() < minIntervalMs) return;
  }

  const batchSize = Math.max(1, Math.min(25, remainingThisHour, Math.ceil(emailsPerHour / 60)));
  const recipients = await EmailMarketingRecipient.findAll({
    where: { campaignId: campaign.id, status: "pending" },
    include: [{ model: Contact, as: "contact" }],
    order: [["id", "ASC"]],
    limit: batchSize
  });

  const user = campaign.userId ? await User.findByPk(campaign.userId) : null;
  const profile = user?.profile || "admin";

  for (const recipient of recipients) {
    const contact = recipient.contact || {};
    try {
      await recipient.update({ status: "processing", attempts: Number(recipient.attempts || 0) + 1, lastError: null });
      const renderedSubject = replaceEmailMarketingVariables(campaign.subject, contact);
      const renderedHtml = buildEmailMarketingHtml(campaign, contact);
      const body = replaceEmailMarketingVariables(campaign.bodyText || stripHtml(campaign.html), contact);
      const message = await sendEmail(campaign.companyId, {
        accountId: campaign.accountId,
        to: recipient.email,
        subject: renderedSubject,
        body,
        html: renderedHtml,
        userId: campaign.userId || user?.id,
        profile
      });
      await recipient.update({
        status: "sent",
        sentAt: new Date(),
        processedAt: new Date(),
        emailMessageId: message.id,
        lastError: null
      });
    } catch (err: any) {
      const attempts = Number(recipient.attempts || 1);
      const finalStatus = attempts >= 3 ? "failed" : "pending";
      const message = err?.message || "Falha ao enviar email";
      await recipient.update({
        status: finalStatus,
        processedAt: new Date(),
        lastError: message
      });
      await campaign.update({ lastError: message });
      logger.warn(`[EmailMarketing] campaign=${campaign.id} recipient=${recipient.id} ${message}`);
    }
  }

  const updated = await refreshEmailMarketingCounters(campaign.id);
  await finalizeCampaignIfDone(updated);
  await emitEmailMarketingEvent(campaign.companyId, { action: "update", record: updated });
};

export const processDueEmailMarketingCampaigns = async (): Promise<void> => {
  const campaigns = await EmailMarketingCampaign.findAll({
    where: {
      status: { [Op.in]: ["PROGRAMADA", "EM_ANDAMENTO"] },
      [Op.or]: [
        { scheduledAt: null },
        { scheduledAt: { [Op.lte]: new Date() } }
      ]
    },
    include: CAMPAIGN_INCLUDE,
    order: [["scheduledAt", "ASC"]],
    limit: 10
  });

  for (const campaign of campaigns) {
    try {
      await processEmailMarketingCampaign(campaign);
    } catch (err: any) {
      logger.warn(`[EmailMarketingScheduler] ${err?.message || err}`);
    }
  }
};
