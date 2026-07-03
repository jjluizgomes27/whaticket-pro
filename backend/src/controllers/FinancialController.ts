import { Request, Response } from "express";
import { Op } from "sequelize";
import AppError from "../errors/AppError";
import { hasPermission } from "../helpers/PermissionAdapter";
import FinancialAccount from "../models/FinancialAccount";
import FinancialCategory from "../models/FinancialCategory";
import FinancialTransaction from "../models/FinancialTransaction";
import Contact from "../models/Contact";
import Queue from "../models/Queue";
import User from "../models/User";
import UserQueue from "../models/UserQueue";

type FinancialType = "income" | "expense";
type FinancialStatus = "pending" | "paid" | "canceled";

const defaultCategories = [
  { name: "Despesa fixa", type: "expense", color: "#ef5350" },
  { name: "Compras", type: "expense", color: "#ff9800" },
  { name: "Operacional", type: "expense", color: "#8d6e63" },
  { name: "Venda de produto", type: "income", color: "#2e7d32" },
  { name: "Entrada bruta", type: "income", color: "#1976d2" },
  { name: "Serviços", type: "income", color: "#00897b" }
];

const toNumber = (value: any): number => {
  if (value === null || value === undefined || value === "") return 0;
  const parsed = Number(String(value).replace(",", "."));
  return Number.isFinite(parsed) ? parsed : 0;
};

const toNullableNumber = (value: any): number | null => {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
};

const todayISO = (): string => new Date().toISOString().slice(0, 10);

const getMonthStart = (): string => {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth(), 1).toISOString().slice(0, 10);
};

const getMonthEnd = (): string => {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString().slice(0, 10);
};

const getLoggedUser = async (req: Request): Promise<User> => {
  const id = Number(req.user.id);
  const user = await User.findByPk(id);
  if (!user) throw new AppError("ERR_USER_NOT_FOUND", 404);
  return user;
};

const canManageAllFinancial = (user: User): boolean =>
  user.super === true || user.profile === "admin" || hasPermission(user, "financial.manage-all");

const getUserQueueIds = async (userId: number): Promise<number[]> => {
  const rows = await UserQueue.findAll({ where: { userId }, attributes: ["queueId"] });
  return rows.map(row => Number(row.queueId)).filter(Boolean);
};

const buildScopedTransactionWhere = async (req: Request, extraWhere: any = {}): Promise<any> => {
  const user = await getLoggedUser(req);
  const companyId = Number(req.user.companyId);
  const where: any = { companyId, ...extraWhere };

  if (!canManageAllFinancial(user)) {
    const queueIds = await getUserQueueIds(Number(user.id));
    where[Op.and] = [
      ...(where[Op.and] || []),
      {
        [Op.or]: [
          { userId: user.id },
          { createdById: user.id },
          ...(queueIds.length ? [{ queueId: { [Op.in]: queueIds } }] : [])
        ]
      }
    ];
  }

  return where;
};

const assertCompanyRecord = async (model: any, id: number | null, companyId: number, label: string) => {
  if (!id) return;
  const record = await model.findOne({ where: { id, companyId } });
  if (!record) throw new AppError(`${label}_NOT_FOUND`, 404);
};

const ensureDefaultCategories = async (companyId: number): Promise<void> => {
  const count = await FinancialCategory.count({ where: { companyId } });
  if (count > 0) return;

  await FinancialCategory.bulkCreate(
    defaultCategories.map(category => ({
      ...category,
      companyId,
      active: true
    }))
  );
};

const buildTransactionPayload = async (req: Request) => {
  const companyId = Number(req.user.companyId);
  const amount = toNumber(req.body.amount);
  const type = String(req.body.type || "").trim() as FinancialType;
  const status = String(req.body.status || "pending").trim() as FinancialStatus;
  const title = String(req.body.title || "").trim();
  const dueDate = String(req.body.dueDate || "").slice(0, 10);
  const paymentDate = req.body.paymentDate ? String(req.body.paymentDate).slice(0, 10) : null;

  if (!["income", "expense"].includes(type)) throw new AppError("ERR_INVALID_FINANCIAL_TYPE", 400);
  if (!["pending", "paid", "canceled"].includes(status)) throw new AppError("ERR_INVALID_FINANCIAL_STATUS", 400);
  if (!title) throw new AppError("ERR_FINANCIAL_TITLE_REQUIRED", 400);
  if (!dueDate) throw new AppError("ERR_FINANCIAL_DUE_DATE_REQUIRED", 400);
  if (amount <= 0) throw new AppError("ERR_FINANCIAL_AMOUNT_REQUIRED", 400);

  const accountId = toNullableNumber(req.body.accountId);
  const categoryId = toNullableNumber(req.body.categoryId);
  const contactId = toNullableNumber(req.body.contactId);
  const queueId = toNullableNumber(req.body.queueId);
  const userId = toNullableNumber(req.body.userId);

  await assertCompanyRecord(FinancialAccount, accountId, companyId, "FINANCIAL_ACCOUNT");
  await assertCompanyRecord(FinancialCategory, categoryId, companyId, "FINANCIAL_CATEGORY");
  await assertCompanyRecord(Contact, contactId, companyId, "CONTACT");
  await assertCompanyRecord(Queue, queueId, companyId, "QUEUE");
  await assertCompanyRecord(User, userId, companyId, "USER");

  return {
    type,
    status,
    title,
    description: req.body.description ? String(req.body.description) : null,
    amount,
    dueDate,
    paymentDate: status === "paid" ? paymentDate || todayISO() : paymentDate,
    recurrence: req.body.recurrence ? String(req.body.recurrence) : "none",
    origin: req.body.origin ? String(req.body.origin) : "other",
    documentNumber: req.body.documentNumber ? String(req.body.documentNumber) : null,
    channel: "financial",
    metadata: req.body.metadata && typeof req.body.metadata === "object" ? req.body.metadata : {},
    companyId,
    accountId,
    categoryId,
    contactId,
    queueId,
    userId
  };
};

export const listAccounts = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  const accounts = await FinancialAccount.findAll({
    where: { companyId },
    order: [["active", "DESC"], ["name", "ASC"]]
  });

  return res.json(accounts);
};

export const storeAccount = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  const name = String(req.body.name || "").trim();
  if (!name) throw new AppError("ERR_FINANCIAL_ACCOUNT_NAME_REQUIRED", 400);

  const account = await FinancialAccount.create({
    name,
    type: req.body.type || "bank",
    bankName: req.body.bankName || null,
    accountNumber: req.body.accountNumber || null,
    openingBalance: toNumber(req.body.openingBalance),
    active: req.body.active !== false,
    companyId
  });

  return res.status(201).json(account);
};

export const updateAccount = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  const account = await FinancialAccount.findOne({ where: { id: req.params.accountId, companyId } });
  if (!account) throw new AppError("FINANCIAL_ACCOUNT_NOT_FOUND", 404);

  await account.update({
    name: req.body.name !== undefined ? String(req.body.name).trim() : account.name,
    type: req.body.type !== undefined ? String(req.body.type) : account.type,
    bankName: req.body.bankName !== undefined ? req.body.bankName || null : account.bankName,
    accountNumber: req.body.accountNumber !== undefined ? req.body.accountNumber || null : account.accountNumber,
    openingBalance: req.body.openingBalance !== undefined ? toNumber(req.body.openingBalance) : account.openingBalance,
    active: req.body.active !== undefined ? Boolean(req.body.active) : account.active
  });

  return res.json(account);
};

export const removeAccount = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  const account = await FinancialAccount.findOne({ where: { id: req.params.accountId, companyId } });
  if (!account) throw new AppError("FINANCIAL_ACCOUNT_NOT_FOUND", 404);
  await account.update({ active: false });
  return res.status(204).send();
};

export const listCategories = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  await ensureDefaultCategories(companyId);

  const where: any = { companyId };
  if (req.query.type) where.type = { [Op.in]: ["both", String(req.query.type)] };

  const categories = await FinancialCategory.findAll({
    where,
    order: [["active", "DESC"], ["type", "ASC"], ["name", "ASC"]]
  });

  return res.json(categories);
};

export const storeCategory = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  const name = String(req.body.name || "").trim();
  const type = String(req.body.type || "expense");
  if (!name) throw new AppError("ERR_FINANCIAL_CATEGORY_NAME_REQUIRED", 400);
  if (!["income", "expense", "both"].includes(type)) throw new AppError("ERR_INVALID_FINANCIAL_CATEGORY_TYPE", 400);

  const category = await FinancialCategory.create({
    name,
    type,
    color: req.body.color || "#607d8b",
    active: req.body.active !== false,
    companyId
  });

  return res.status(201).json(category);
};

export const updateCategory = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  const category = await FinancialCategory.findOne({ where: { id: req.params.categoryId, companyId } });
  if (!category) throw new AppError("FINANCIAL_CATEGORY_NOT_FOUND", 404);

  await category.update({
    name: req.body.name !== undefined ? String(req.body.name).trim() : category.name,
    type: req.body.type !== undefined ? String(req.body.type) : category.type,
    color: req.body.color !== undefined ? String(req.body.color) : category.color,
    active: req.body.active !== undefined ? Boolean(req.body.active) : category.active
  });

  return res.json(category);
};

export const removeCategory = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  const category = await FinancialCategory.findOne({ where: { id: req.params.categoryId, companyId } });
  if (!category) throw new AppError("FINANCIAL_CATEGORY_NOT_FOUND", 404);
  await category.update({ active: false });
  return res.status(204).send();
};

const transactionIncludes = [
  { model: FinancialAccount, as: "account", attributes: ["id", "name", "type"] },
  { model: FinancialCategory, as: "category", attributes: ["id", "name", "type", "color"] },
  { model: Contact, as: "contact", attributes: ["id", "name", "number", "email", "cpfCnpj", "fantasyName"] },
  { model: Queue, as: "queue", attributes: ["id", "name", "color"] },
  { model: User, as: "user", attributes: ["id", "name"] },
  { model: User, as: "createdBy", attributes: ["id", "name"] }
];

export const listTransactions = async (req: Request, res: Response): Promise<Response> => {
  const {
    type,
    status,
    accountId,
    categoryId,
    contactId,
    queueId,
    userId,
    dateStart,
    dateEnd,
    searchParam,
    pageNumber = "1",
    limit = "25"
  } = req.query as any;

  const extraWhere: any = {};
  if (type) extraWhere.type = String(type);
  if (status) extraWhere.status = String(status);
  if (accountId) extraWhere.accountId = Number(accountId);
  if (categoryId) extraWhere.categoryId = Number(categoryId);
  if (contactId) extraWhere.contactId = Number(contactId);
  if (queueId) extraWhere.queueId = Number(queueId);
  if (userId) extraWhere.userId = Number(userId);
  if (dateStart || dateEnd) {
    extraWhere.dueDate = {
      ...(dateStart ? { [Op.gte]: String(dateStart) } : {}),
      ...(dateEnd ? { [Op.lte]: String(dateEnd) } : {})
    };
  }
  if (searchParam) {
    extraWhere[Op.or] = [
      { title: { [Op.iLike]: `%${searchParam}%` } },
      { description: { [Op.iLike]: `%${searchParam}%` } },
      { documentNumber: { [Op.iLike]: `%${searchParam}%` } }
    ];
  }

  const parsedLimit = Math.min(Math.max(Number(limit) || 25, 1), 100);
  const parsedPage = Math.max(Number(pageNumber) || 1, 1);
  const offset = (parsedPage - 1) * parsedLimit;
  const where = await buildScopedTransactionWhere(req, extraWhere);

  const { count, rows } = await FinancialTransaction.findAndCountAll({
    where,
    include: transactionIncludes,
    distinct: true,
    limit: parsedLimit,
    offset,
    order: [["dueDate", "ASC"], ["id", "DESC"]]
  });

  return res.json({
    records: rows,
    count,
    hasMore: count > offset + rows.length
  });
};

export const storeTransaction = async (req: Request, res: Response): Promise<Response> => {
  const payload = await buildTransactionPayload(req);
  const transaction = await FinancialTransaction.create({
    ...payload,
    createdById: Number(req.user.id)
  });

  const record = await FinancialTransaction.findByPk(transaction.id, { include: transactionIncludes });
  return res.status(201).json(record);
};

export const updateTransaction = async (req: Request, res: Response): Promise<Response> => {
  const where = await buildScopedTransactionWhere(req, { id: Number(req.params.transactionId) });
  const transaction = await FinancialTransaction.findOne({ where });
  if (!transaction) throw new AppError("FINANCIAL_TRANSACTION_NOT_FOUND", 404);

  const payload = await buildTransactionPayload(req);
  await transaction.update(payload);

  const record = await FinancialTransaction.findByPk(transaction.id, { include: transactionIncludes });
  return res.json(record);
};

export const removeTransaction = async (req: Request, res: Response): Promise<Response> => {
  const where = await buildScopedTransactionWhere(req, { id: Number(req.params.transactionId) });
  const transaction = await FinancialTransaction.findOne({ where });
  if (!transaction) throw new AppError("FINANCIAL_TRANSACTION_NOT_FOUND", 404);

  await transaction.destroy();
  return res.status(204).send();
};

const sumBy = (records: FinancialTransaction[], predicate: (record: FinancialTransaction) => boolean): number =>
  records.reduce((sum, record) => sum + (predicate(record) ? toNumber(record.amount) : 0), 0);

export const summary = async (req: Request, res: Response): Promise<Response> => {
  const companyId = Number(req.user.companyId);
  const dateStart = String(req.query.dateStart || getMonthStart()).slice(0, 10);
  const dateEnd = String(req.query.dateEnd || getMonthEnd()).slice(0, 10);
  const today = todayISO();

  await ensureDefaultCategories(companyId);

  const periodWhere = await buildScopedTransactionWhere(req, {
    status: { [Op.ne]: "canceled" },
    dueDate: { [Op.between]: [dateStart, dateEnd] }
  });
  const periodRecords = await FinancialTransaction.findAll({
    where: periodWhere,
    include: transactionIncludes,
    order: [["dueDate", "ASC"]]
  });

  const balanceWhere = await buildScopedTransactionWhere(req, {
    status: "paid",
    paymentDate: { [Op.lte]: dateEnd }
  });
  const balanceRecords = await FinancialTransaction.findAll({ where: balanceWhere });
  const accounts = await FinancialAccount.findAll({ where: { companyId, active: true } });

  const openingBalance = accounts.reduce((sum, account) => sum + toNumber(account.openingBalance), 0);
  const paidIncomeToDate = sumBy(balanceRecords, record => record.type === "income");
  const paidExpenseToDate = sumBy(balanceRecords, record => record.type === "expense");
  const bankBalance = openingBalance + paidIncomeToDate - paidExpenseToDate;

  const totals = {
    incomePaid: sumBy(periodRecords, record => record.type === "income" && record.status === "paid"),
    expensePaid: sumBy(periodRecords, record => record.type === "expense" && record.status === "paid"),
    receivablePending: sumBy(periodRecords, record => record.type === "income" && record.status === "pending"),
    payablePending: sumBy(periodRecords, record => record.type === "expense" && record.status === "pending"),
    receivableOverdue: sumBy(periodRecords, record => record.type === "income" && record.status === "pending" && record.dueDate < today),
    payableOverdue: sumBy(periodRecords, record => record.type === "expense" && record.status === "pending" && record.dueDate < today),
    grossSales: sumBy(periodRecords, record => record.type === "income" && ["product_sale", "gross_entry"].includes(record.origin)),
    fixedExpenses: sumBy(periodRecords, record => record.type === "expense" && record.origin === "fixed_expense"),
    purchaseExpenses: sumBy(periodRecords, record => record.type === "expense" && record.origin === "purchase"),
    bankBalance
  };

  const monthlyMap = new Map<string, any>();
  const categoryMap = new Map<string, any>();

  periodRecords.forEach(record => {
    const month = String(record.dueDate).slice(0, 7);
    const monthly = monthlyMap.get(month) || { month, income: 0, expense: 0, balance: 0 };
    const amount = toNumber(record.amount);
    if (record.type === "income") monthly.income += amount;
    if (record.type === "expense") monthly.expense += amount;
    monthly.balance = monthly.income - monthly.expense;
    monthlyMap.set(month, monthly);

    const categoryName = record.category?.name || "Sem categoria";
    const categoryKey = `${record.type}:${categoryName}`;
    const category = categoryMap.get(categoryKey) || {
      name: categoryName,
      type: record.type,
      value: 0,
      color: record.category?.color || "#607d8b"
    };
    category.value += amount;
    categoryMap.set(categoryKey, category);
  });

  const nextDue = periodRecords
    .filter(record => record.status === "pending")
    .sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
    .slice(0, 8);

  return res.json({
    dateStart,
    dateEnd,
    totals,
    charts: {
      monthly: Array.from(monthlyMap.values()),
      categories: Array.from(categoryMap.values())
    },
    nextDue
  });
};
