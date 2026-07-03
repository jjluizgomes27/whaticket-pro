import { Router } from "express";
import isAuth from "../middleware/isAuth";
import { checkPermission, checkAnyPermission } from "../middleware/checkPermission";
import * as FinancialController from "../controllers/FinancialController";

const financialRoutes = Router();

financialRoutes.get(
  "/financial/summary",
  isAuth,
  checkAnyPermission(["financial.view", "financial.reports"]),
  FinancialController.summary
);

financialRoutes.get("/financial/accounts", isAuth, checkPermission("financial.view"), FinancialController.listAccounts);
financialRoutes.post("/financial/accounts", isAuth, checkPermission("financial.create"), FinancialController.storeAccount);
financialRoutes.put("/financial/accounts/:accountId", isAuth, checkPermission("financial.edit"), FinancialController.updateAccount);
financialRoutes.delete("/financial/accounts/:accountId", isAuth, checkPermission("financial.delete"), FinancialController.removeAccount);

financialRoutes.get("/financial/categories", isAuth, checkPermission("financial.view"), FinancialController.listCategories);
financialRoutes.post("/financial/categories", isAuth, checkPermission("financial.create"), FinancialController.storeCategory);
financialRoutes.put("/financial/categories/:categoryId", isAuth, checkPermission("financial.edit"), FinancialController.updateCategory);
financialRoutes.delete("/financial/categories/:categoryId", isAuth, checkPermission("financial.delete"), FinancialController.removeCategory);

financialRoutes.get("/financial/transactions", isAuth, checkPermission("financial.view"), FinancialController.listTransactions);
financialRoutes.post("/financial/transactions", isAuth, checkPermission("financial.create"), FinancialController.storeTransaction);
financialRoutes.put("/financial/transactions/:transactionId", isAuth, checkPermission("financial.edit"), FinancialController.updateTransaction);
financialRoutes.delete("/financial/transactions/:transactionId", isAuth, checkPermission("financial.delete"), FinancialController.removeTransaction);

export default financialRoutes;
