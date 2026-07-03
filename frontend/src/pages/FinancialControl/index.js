import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import AddIcon from "@material-ui/icons/Add";
import AccountBalanceIcon from "@material-ui/icons/AccountBalance";
import AssessmentIcon from "@material-ui/icons/Assessment";
import AttachMoneyIcon from "@material-ui/icons/AttachMoney";
import CategoryIcon from "@material-ui/icons/Category";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import EditIcon from "@material-ui/icons/Edit";
import PaymentIcon from "@material-ui/icons/Payment";
import ReceiptIcon from "@material-ui/icons/Receipt";
import RefreshIcon from "@material-ui/icons/Refresh";
import SearchIcon from "@material-ui/icons/Search";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis
} from "recharts";
import { toast } from "react-toastify";

import MainContainer from "../../components/MainContainer";
import MainHeader from "../../components/MainHeader";
import MainHeaderButtonsWrapper from "../../components/MainHeaderButtonsWrapper";
import Title from "../../components/Title";
import ForbiddenPage from "../../components/ForbiddenPage";
import TableRowSkeleton from "../../components/TableRowSkeleton";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import usePermissions from "../../hooks/usePermissions";

const currency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL"
});

const useStyles = makeStyles((theme) => ({
  header: {
    justifyContent: "space-between",
    gap: theme.spacing(2)
  },
  rootPaper: {
    flex: 1,
    padding: theme.spacing(2),
    overflowY: "auto",
    borderRadius: 8,
    ...theme.scrollbarStyles
  },
  toolbar: {
    display: "flex",
    gap: theme.spacing(1),
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: theme.spacing(2),
    flexWrap: "wrap"
  },
  filters: {
    display: "flex",
    gap: theme.spacing(1),
    alignItems: "center",
    flexWrap: "wrap"
  },
  metricGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(2)
  },
  metricCard: {
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    padding: theme.spacing(1.5),
    background: theme.palette.type === "dark" ? "#1f2937" : "#fff"
  },
  metricLabel: {
    fontSize: 12,
    color: theme.palette.text.secondary,
    textTransform: "uppercase"
  },
  metricValue: {
    fontWeight: 700,
    marginTop: theme.spacing(0.5)
  },
  chartGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(280px, 1.4fr) minmax(260px, 1fr)",
    gap: theme.spacing(2),
    [theme.breakpoints.down("sm")]: {
      gridTemplateColumns: "1fr"
    }
  },
  chartPanel: {
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    padding: theme.spacing(2),
    minHeight: 320
  },
  chartTitle: {
    fontWeight: 700,
    marginBottom: theme.spacing(1)
  },
  tableWrapper: {
    overflowX: "auto"
  },
  colorSwatch: {
    display: "inline-block",
    width: 12,
    height: 12,
    borderRadius: 3,
    marginRight: theme.spacing(1),
    verticalAlign: "middle"
  },
  actions: {
    whiteSpace: "nowrap"
  },
  formGrid: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(220px, 1fr))",
    gap: theme.spacing(2),
    [theme.breakpoints.down("xs")]: {
      gridTemplateColumns: "1fr"
    }
  },
  fullField: {
    gridColumn: "1 / -1"
  },
  statusPaid: {
    background: "#e8f5e9",
    color: "#1b5e20"
  },
  statusPending: {
    background: "#fff8e1",
    color: "#8d6e00"
  },
  statusOverdue: {
    background: "#ffebee",
    color: "#b71c1c"
  },
  statusCanceled: {
    background: "#eceff1",
    color: "#455a64"
  }
}));

const emptyTransaction = {
  type: "expense",
  title: "",
  amount: "",
  dueDate: new Date().toISOString().slice(0, 10),
  paymentDate: "",
  status: "pending",
  accountId: "",
  categoryId: "",
  contactId: "",
  queueId: "",
  userId: "",
  origin: "other",
  recurrence: "none",
  documentNumber: "",
  description: ""
};

const emptyAccount = {
  name: "",
  type: "bank",
  bankName: "",
  accountNumber: "",
  openingBalance: 0,
  active: true
};

const emptyCategory = {
  name: "",
  type: "expense",
  color: "#607d8b",
  active: true
};

const accountTypes = [
  { value: "bank", label: "Banco" },
  { value: "cash", label: "Caixa" },
  { value: "credit_card", label: "Cartão" },
  { value: "other", label: "Outra" }
];

const origins = [
  { value: "fixed_expense", label: "Despesa fixa" },
  { value: "purchase", label: "Compra" },
  { value: "gross_entry", label: "Entrada bruta" },
  { value: "product_sale", label: "Venda de produto" },
  { value: "service_sale", label: "Venda de serviço" },
  { value: "bank_balance", label: "Saldo bancário" },
  { value: "other", label: "Outro" }
];

const recurrenceOptions = [
  { value: "none", label: "Sem recorrência" },
  { value: "fixed", label: "Fixa" },
  { value: "monthly", label: "Mensal" },
  { value: "installment", label: "Parcelada" }
];

const formatMoney = value => currency.format(Number(value || 0));

const effectiveStatus = record => {
  if (record.status !== "pending") return record.status;
  const today = new Date().toISOString().slice(0, 10);
  return record.dueDate < today ? "overdue" : "pending";
};

const statusLabel = status => ({
  paid: "Pago",
  pending: "Pendente",
  overdue: "Vencido",
  canceled: "Cancelado"
}[status] || status);

const typeLabel = type => type === "income" ? "Receita" : "Despesa";

const FinancialControl = () => {
  const classes = useStyles();
  const { hasPermission } = usePermissions();
  const canView = hasPermission("financial.view");
  const canCreate = hasPermission("financial.create");
  const canEdit = hasPermission("financial.edit");
  const canDelete = hasPermission("financial.delete");

  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({
    dateStart: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10),
    dateEnd: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).toISOString().slice(0, 10),
    searchParam: ""
  });

  const [transactionModalOpen, setTransactionModalOpen] = useState(false);
  const [transactionForm, setTransactionForm] = useState(emptyTransaction);
  const [editingTransaction, setEditingTransaction] = useState(null);

  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountForm, setAccountForm] = useState(emptyAccount);
  const [editingAccount, setEditingAccount] = useState(null);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState(emptyCategory);
  const [editingCategory, setEditingCategory] = useState(null);

  const activeTransactionType = tab === 4 ? "income" : "expense";

  const loadReferences = useCallback(async () => {
    try {
      const [accountsResp, categoriesResp, contactsResp, queuesResp, usersResp] = await Promise.all([
        api.get("/financial/accounts"),
        api.get("/financial/categories"),
        api.get("/contacts/list"),
        api.get("/queue"),
        api.get("/users/list")
      ]);
      setAccounts(accountsResp.data || []);
      setCategories(categoriesResp.data || []);
      setContacts(Array.isArray(contactsResp.data) ? contactsResp.data.slice(0, 300) : []);
      setQueues(queuesResp.data || []);
      setUsers(usersResp.data || []);
    } catch (err) {
      toastError(err);
    }
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      const { data } = await api.get("/financial/summary", {
        params: {
          dateStart: filters.dateStart,
          dateEnd: filters.dateEnd
        }
      });
      setSummary(data);
    } catch (err) {
      toastError(err);
    }
  }, [filters.dateEnd, filters.dateStart]);

  const loadTransactions = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get("/financial/transactions", {
        params: {
          type: activeTransactionType,
          dateStart: filters.dateStart,
          dateEnd: filters.dateEnd,
          searchParam: filters.searchParam,
          limit: 100
        }
      });
      setTransactions(data.records || []);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [activeTransactionType, filters.dateEnd, filters.dateStart, filters.searchParam]);

  const refreshAll = useCallback(async () => {
    await Promise.all([loadReferences(), loadSummary()]);
    if (tab === 3 || tab === 4) {
      await loadTransactions();
    }
  }, [loadReferences, loadSummary, loadTransactions, tab]);

  useEffect(() => {
    if (!canView) return;
    refreshAll();
  }, [canView, refreshAll]);

  useEffect(() => {
    if (!canView || (tab !== 3 && tab !== 4)) return;
    loadTransactions();
  }, [canView, loadTransactions, tab]);

  const categoriesForType = useMemo(
    () => categories.filter(category => category.active !== false && (category.type === activeTransactionType || category.type === "both")),
    [activeTransactionType, categories]
  );

  const handleOpenTransaction = (type, record = null) => {
    setEditingTransaction(record);
    setTransactionForm(record ? {
      type: record.type,
      title: record.title || "",
      amount: record.amount || "",
      dueDate: record.dueDate || new Date().toISOString().slice(0, 10),
      paymentDate: record.paymentDate || "",
      status: record.status || "pending",
      accountId: record.accountId || "",
      categoryId: record.categoryId || "",
      contactId: record.contactId || "",
      queueId: record.queueId || "",
      userId: record.userId || "",
      origin: record.origin || "other",
      recurrence: record.recurrence || "none",
      documentNumber: record.documentNumber || "",
      description: record.description || ""
    } : { ...emptyTransaction, type });
    setTransactionModalOpen(true);
  };

  const handleSaveTransaction = async () => {
    try {
      const payload = {
        ...transactionForm,
        amount: Number(String(transactionForm.amount).replace(",", ".")),
        accountId: transactionForm.accountId || null,
        categoryId: transactionForm.categoryId || null,
        contactId: transactionForm.contactId || null,
        queueId: transactionForm.queueId || null,
        userId: transactionForm.userId || null,
        paymentDate: transactionForm.paymentDate || null
      };

      if (editingTransaction) {
        await api.put(`/financial/transactions/${editingTransaction.id}`, payload);
        toast.success("Lançamento atualizado");
      } else {
        await api.post("/financial/transactions", payload);
        toast.success("Lançamento criado");
      }

      setTransactionModalOpen(false);
      await Promise.all([loadTransactions(), loadSummary()]);
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeleteTransaction = async record => {
    if (!window.confirm(`Excluir "${record.title}"?`)) return;
    try {
      await api.delete(`/financial/transactions/${record.id}`);
      toast.success("Lançamento excluído");
      await Promise.all([loadTransactions(), loadSummary()]);
    } catch (err) {
      toastError(err);
    }
  };

  const handleOpenAccount = (record = null) => {
    setEditingAccount(record);
    setAccountForm(record ? {
      name: record.name || "",
      type: record.type || "bank",
      bankName: record.bankName || "",
      accountNumber: record.accountNumber || "",
      openingBalance: record.openingBalance || 0,
      active: record.active !== false
    } : emptyAccount);
    setAccountModalOpen(true);
  };

  const handleSaveAccount = async () => {
    try {
      const payload = {
        ...accountForm,
        openingBalance: Number(String(accountForm.openingBalance).replace(",", "."))
      };
      if (editingAccount) {
        await api.put(`/financial/accounts/${editingAccount.id}`, payload);
        toast.success("Conta atualizada");
      } else {
        await api.post("/financial/accounts", payload);
        toast.success("Conta criada");
      }
      setAccountModalOpen(false);
      await Promise.all([loadReferences(), loadSummary()]);
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeactivateAccount = async record => {
    if (!window.confirm(`Inativar conta "${record.name}"?`)) return;
    try {
      await api.delete(`/financial/accounts/${record.id}`);
      toast.success("Conta inativada");
      await loadReferences();
    } catch (err) {
      toastError(err);
    }
  };

  const handleOpenCategory = (record = null) => {
    setEditingCategory(record);
    setCategoryForm(record ? {
      name: record.name || "",
      type: record.type || "expense",
      color: record.color || "#607d8b",
      active: record.active !== false
    } : emptyCategory);
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = async () => {
    try {
      if (editingCategory) {
        await api.put(`/financial/categories/${editingCategory.id}`, categoryForm);
        toast.success("Categoria atualizada");
      } else {
        await api.post("/financial/categories", categoryForm);
        toast.success("Categoria criada");
      }
      setCategoryModalOpen(false);
      await loadReferences();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDeactivateCategory = async record => {
    if (!window.confirm(`Inativar categoria "${record.name}"?`)) return;
    try {
      await api.delete(`/financial/categories/${record.id}`);
      toast.success("Categoria inativada");
      await loadReferences();
    } catch (err) {
      toastError(err);
    }
  };

  if (!canView) return <ForbiddenPage />;

  const totals = summary?.totals || {};
  const monthlyData = summary?.charts?.monthly || [];
  const categoryData = summary?.charts?.categories || [];

  return (
    <MainContainer>
      <MainHeader className={classes.header}>
        <Title>Controle Financeiro</Title>
        <MainHeaderButtonsWrapper>
          <Button
            variant="outlined"
            color="primary"
            startIcon={<RefreshIcon />}
            onClick={refreshAll}
          >
            Atualizar
          </Button>
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.rootPaper}>
        <Box className={classes.toolbar}>
          <Tabs
            value={tab}
            onChange={(_, value) => setTab(value)}
            indicatorColor="primary"
            textColor="primary"
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab icon={<AssessmentIcon />} label="Visão Geral" />
            <Tab icon={<AccountBalanceIcon />} label="Contas" />
            <Tab icon={<CategoryIcon />} label="Categorias" />
            <Tab icon={<PaymentIcon />} label="A Pagar" />
            <Tab icon={<ReceiptIcon />} label="A Receber" />
          </Tabs>
          <Box className={classes.filters}>
            <TextField
              label="Início"
              type="date"
              size="small"
              variant="outlined"
              value={filters.dateStart}
              InputLabelProps={{ shrink: true }}
              onChange={e => setFilters(prev => ({ ...prev, dateStart: e.target.value }))}
            />
            <TextField
              label="Fim"
              type="date"
              size="small"
              variant="outlined"
              value={filters.dateEnd}
              InputLabelProps={{ shrink: true }}
              onChange={e => setFilters(prev => ({ ...prev, dateEnd: e.target.value }))}
            />
          </Box>
        </Box>

        {tab === 0 && (
          <>
            <Box className={classes.metricGrid}>
              <Metric label="Entrada bruta" value={formatMoney(totals.grossSales)} icon={<AttachMoneyIcon />} />
              <Metric label="Receitas pagas" value={formatMoney(totals.incomePaid)} />
              <Metric label="Despesas pagas" value={formatMoney(totals.expensePaid)} />
              <Metric label="Saldo bancário estimado" value={formatMoney(totals.bankBalance)} />
              <Metric label="A receber pendente" value={formatMoney(totals.receivablePending)} />
              <Metric label="A pagar pendente" value={formatMoney(totals.payablePending)} />
              <Metric label="Recebíveis vencidos" value={formatMoney(totals.receivableOverdue)} />
              <Metric label="Débitos vencidos" value={formatMoney(totals.payableOverdue)} />
              <Metric label="Despesas fixas" value={formatMoney(totals.fixedExpenses)} />
              <Metric label="Compras" value={formatMoney(totals.purchaseExpenses)} />
            </Box>

            <Box className={classes.chartGrid}>
              <Paper variant="outlined" className={classes.chartPanel}>
                <Typography className={classes.chartTitle}>Receitas, despesas e saldo</Typography>
                <ResponsiveContainer width="100%" height={260}>
                  <ComposedChart data={monthlyData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis tickFormatter={value => Number(value).toLocaleString("pt-BR")} />
                    <RechartsTooltip formatter={value => formatMoney(value)} />
                    <Legend />
                    <Bar dataKey="income" name="Receitas" fill="#2e7d32" />
                    <Bar dataKey="expense" name="Despesas" fill="#c62828" />
                    <Line type="monotone" dataKey="balance" name="Saldo" stroke="#1565c0" />
                  </ComposedChart>
                </ResponsiveContainer>
              </Paper>

              <Paper variant="outlined" className={classes.chartPanel}>
                <Typography className={classes.chartTitle}>Categorias</Typography>
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" outerRadius={92} label>
                      {categoryData.map((entry, index) => (
                        <Cell key={`${entry.name}-${index}`} fill={entry.color || "#607d8b"} />
                      ))}
                    </Pie>
                    <RechartsTooltip formatter={value => formatMoney(value)} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </Paper>
            </Box>

            <Box mt={2}>
              <Paper variant="outlined" className={classes.chartPanel}>
                <Typography className={classes.chartTitle}>Próximos vencimentos</Typography>
                <TransactionTable
                  records={summary?.nextDue || []}
                  loading={false}
                  classes={classes}
                  canEdit={canEdit}
                  canDelete={canDelete}
                  onEdit={record => handleOpenTransaction(record.type, record)}
                  onDelete={handleDeleteTransaction}
                  compact
                />
              </Paper>
            </Box>
          </>
        )}

        {tab === 1 && (
          <>
            <Box className={classes.toolbar}>
              <Typography variant="subtitle1">Cadastro de contas bancárias, caixa e cartões</Typography>
              {canCreate && (
                <Button color="primary" variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenAccount()}>
                  Nova conta
                </Button>
              )}
            </Box>
            <Box className={classes.tableWrapper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Conta</TableCell>
                    <TableCell>Tipo</TableCell>
                    <TableCell>Banco</TableCell>
                    <TableCell>Saldo inicial</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Ações</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {accounts.map(account => (
                    <TableRow key={account.id}>
                      <TableCell>{account.name}</TableCell>
                      <TableCell>{accountTypes.find(item => item.value === account.type)?.label || account.type}</TableCell>
                      <TableCell>{account.bankName || "-"}</TableCell>
                      <TableCell>{formatMoney(account.openingBalance)}</TableCell>
                      <TableCell>
                        <Chip size="small" label={account.active ? "Ativa" : "Inativa"} />
                      </TableCell>
                      <TableCell align="right" className={classes.actions}>
                        {canEdit && (
                          <IconButton size="small" onClick={() => handleOpenAccount(account)}>
                            <EditIcon />
                          </IconButton>
                        )}
                        {canDelete && account.active && (
                          <IconButton size="small" onClick={() => handleDeactivateAccount(account)}>
                            <DeleteOutlineIcon />
                          </IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </>
        )}

        {tab === 2 && (
          <>
            <Box className={classes.toolbar}>
              <Typography variant="subtitle1">Categorias de receitas, despesas, compras e vendas</Typography>
              {canCreate && (
                <Button color="primary" variant="contained" startIcon={<AddIcon />} onClick={() => handleOpenCategory()}>
                  Nova categoria
                </Button>
              )}
            </Box>
            <Box className={classes.tableWrapper}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Categoria</TableCell>
                    <TableCell>Tipo</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Ações</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {categories.map(category => (
                    <TableRow key={category.id}>
                      <TableCell>
                        <span className={classes.colorSwatch} style={{ backgroundColor: category.color }} />
                        {category.name}
                      </TableCell>
                      <TableCell>{category.type === "both" ? "Ambos" : typeLabel(category.type)}</TableCell>
                      <TableCell>
                        <Chip size="small" label={category.active ? "Ativa" : "Inativa"} />
                      </TableCell>
                      <TableCell align="right" className={classes.actions}>
                        {canEdit && (
                          <IconButton size="small" onClick={() => handleOpenCategory(category)}>
                            <EditIcon />
                          </IconButton>
                        )}
                        {canDelete && category.active && (
                          <IconButton size="small" onClick={() => handleDeactivateCategory(category)}>
                            <DeleteOutlineIcon />
                          </IconButton>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Box>
          </>
        )}

        {(tab === 3 || tab === 4) && (
          <>
            <Box className={classes.toolbar}>
              <Box className={classes.filters}>
                <TextField
                  size="small"
                  variant="outlined"
                  placeholder={tab === 3 ? "Buscar débitos" : "Buscar receitas"}
                  value={filters.searchParam}
                  onChange={e => setFilters(prev => ({ ...prev, searchParam: e.target.value }))}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon />
                      </InputAdornment>
                    )
                  }}
                />
              </Box>
              {canCreate && (
                <Button
                  color="primary"
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => handleOpenTransaction(activeTransactionType)}
                >
                  {tab === 3 ? "Novo débito" : "Nova receita"}
                </Button>
              )}
            </Box>
            <TransactionTable
              records={transactions}
              loading={loading}
              classes={classes}
              canEdit={canEdit}
              canDelete={canDelete}
              onEdit={record => handleOpenTransaction(record.type, record)}
              onDelete={handleDeleteTransaction}
            />
          </>
        )}
      </Paper>

      <TransactionDialog
        open={transactionModalOpen}
        onClose={() => setTransactionModalOpen(false)}
        form={transactionForm}
        setForm={setTransactionForm}
        onSave={handleSaveTransaction}
        editing={!!editingTransaction}
        accounts={accounts.filter(account => account.active !== false)}
        categories={categoriesForType}
        contacts={contacts}
        queues={queues}
        users={users}
        classes={classes}
      />

      <AccountDialog
        open={accountModalOpen}
        onClose={() => setAccountModalOpen(false)}
        form={accountForm}
        setForm={setAccountForm}
        onSave={handleSaveAccount}
        editing={!!editingAccount}
        classes={classes}
      />

      <CategoryDialog
        open={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        form={categoryForm}
        setForm={setCategoryForm}
        onSave={handleSaveCategory}
        editing={!!editingCategory}
        classes={classes}
      />
    </MainContainer>
  );
};

const Metric = ({ label, value, icon }) => {
  const classes = useStyles();
  return (
    <Paper variant="outlined" className={classes.metricCard}>
      <Box display="flex" alignItems="center" justifyContent="space-between">
        <Typography className={classes.metricLabel}>{label}</Typography>
        {icon}
      </Box>
      <Typography variant="h6" className={classes.metricValue}>{value}</Typography>
    </Paper>
  );
};

const TransactionTable = ({ records, loading, classes, canEdit, canDelete, onEdit, onDelete, compact = false }) => (
  <Box className={classes.tableWrapper}>
    <Table size="small">
      <TableHead>
        <TableRow>
          <TableCell>Descrição</TableCell>
          {!compact && <TableCell>Contato</TableCell>}
          <TableCell>Categoria</TableCell>
          <TableCell>Vencimento</TableCell>
          <TableCell>Status</TableCell>
          <TableCell align="right">Valor</TableCell>
          <TableCell align="right">Ações</TableCell>
        </TableRow>
      </TableHead>
      <TableBody>
        {loading && <TableRowSkeleton columns={compact ? 6 : 7} />}
        {!loading && records.length === 0 && (
          <TableRow>
            <TableCell colSpan={compact ? 6 : 7}>
              <Typography color="textSecondary">Nenhum lançamento encontrado.</Typography>
            </TableCell>
          </TableRow>
        )}
        {records.map(record => {
          const status = effectiveStatus(record);
          return (
            <TableRow key={record.id}>
              <TableCell>
                <Typography variant="body2">{record.title}</Typography>
                <Typography variant="caption" color="textSecondary">
                  {typeLabel(record.type)} {record.documentNumber ? `• ${record.documentNumber}` : ""}
                </Typography>
              </TableCell>
              {!compact && <TableCell>{record.contact?.fantasyName || record.contact?.name || "-"}</TableCell>}
              <TableCell>{record.category?.name || "-"}</TableCell>
              <TableCell>{record.dueDate ? new Date(`${record.dueDate}T00:00:00`).toLocaleDateString("pt-BR") : "-"}</TableCell>
              <TableCell>
                <Chip
                  size="small"
                  label={statusLabel(status)}
                  className={
                    status === "paid"
                      ? classes.statusPaid
                      : status === "overdue"
                        ? classes.statusOverdue
                        : status === "canceled"
                          ? classes.statusCanceled
                          : classes.statusPending
                  }
                />
              </TableCell>
              <TableCell align="right">{formatMoney(record.amount)}</TableCell>
              <TableCell align="right" className={classes.actions}>
                {canEdit && (
                  <Tooltip title="Editar">
                    <IconButton size="small" onClick={() => onEdit(record)}>
                      <EditIcon />
                    </IconButton>
                  </Tooltip>
                )}
                {canDelete && (
                  <Tooltip title="Excluir">
                    <IconButton size="small" onClick={() => onDelete(record)}>
                      <DeleteOutlineIcon />
                    </IconButton>
                  </Tooltip>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  </Box>
);

const TransactionDialog = ({ open, onClose, form, setForm, onSave, editing, accounts, categories, contacts, queues, users, classes }) => (
  <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
    <DialogTitle>{editing ? "Editar lançamento" : form.type === "income" ? "Nova receita" : "Novo débito"}</DialogTitle>
    <DialogContent>
      <Box className={classes.formGrid}>
        <TextField select label="Tipo" variant="outlined" value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value }))}>
          <MenuItem value="expense">Despesa</MenuItem>
          <MenuItem value="income">Receita</MenuItem>
        </TextField>
        <TextField select label="Status" variant="outlined" value={form.status} onChange={e => setForm(prev => ({ ...prev, status: e.target.value }))}>
          <MenuItem value="pending">Pendente</MenuItem>
          <MenuItem value="paid">Pago</MenuItem>
          <MenuItem value="canceled">Cancelado</MenuItem>
        </TextField>
        <TextField className={classes.fullField} label="Título" variant="outlined" value={form.title} onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))} />
        <TextField label="Valor" variant="outlined" value={form.amount} onChange={e => setForm(prev => ({ ...prev, amount: e.target.value }))} />
        <TextField label="Vencimento" type="date" variant="outlined" value={form.dueDate} InputLabelProps={{ shrink: true }} onChange={e => setForm(prev => ({ ...prev, dueDate: e.target.value }))} />
        <TextField label="Pagamento" type="date" variant="outlined" value={form.paymentDate} InputLabelProps={{ shrink: true }} onChange={e => setForm(prev => ({ ...prev, paymentDate: e.target.value }))} />
        <TextField select label="Conta" variant="outlined" value={form.accountId} onChange={e => setForm(prev => ({ ...prev, accountId: e.target.value }))}>
          <MenuItem value="">Sem conta</MenuItem>
          {accounts.map(account => <MenuItem key={account.id} value={account.id}>{account.name}</MenuItem>)}
        </TextField>
        <TextField select label="Categoria" variant="outlined" value={form.categoryId} onChange={e => setForm(prev => ({ ...prev, categoryId: e.target.value }))}>
          <MenuItem value="">Sem categoria</MenuItem>
          {categories.map(category => <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>)}
        </TextField>
        <TextField select label="Contato" variant="outlined" value={form.contactId} onChange={e => setForm(prev => ({ ...prev, contactId: e.target.value }))}>
          <MenuItem value="">Sem contato</MenuItem>
          {contacts.map(contact => <MenuItem key={contact.id} value={contact.id}>{contact.fantasyName || contact.name}</MenuItem>)}
        </TextField>
        <TextField select label="Setor" variant="outlined" value={form.queueId} onChange={e => setForm(prev => ({ ...prev, queueId: e.target.value }))}>
          <MenuItem value="">Sem setor</MenuItem>
          {queues.map(queue => <MenuItem key={queue.id} value={queue.id}>{queue.name}</MenuItem>)}
        </TextField>
        <TextField select label="Responsável" variant="outlined" value={form.userId} onChange={e => setForm(prev => ({ ...prev, userId: e.target.value }))}>
          <MenuItem value="">Sem responsável</MenuItem>
          {users.map(user => <MenuItem key={user.id} value={user.id}>{user.name}</MenuItem>)}
        </TextField>
        <TextField select label="Origem" variant="outlined" value={form.origin} onChange={e => setForm(prev => ({ ...prev, origin: e.target.value }))}>
          {origins.map(origin => <MenuItem key={origin.value} value={origin.value}>{origin.label}</MenuItem>)}
        </TextField>
        <TextField select label="Recorrência" variant="outlined" value={form.recurrence} onChange={e => setForm(prev => ({ ...prev, recurrence: e.target.value }))}>
          {recurrenceOptions.map(option => <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>)}
        </TextField>
        <TextField label="Documento" variant="outlined" value={form.documentNumber} onChange={e => setForm(prev => ({ ...prev, documentNumber: e.target.value }))} />
        <TextField className={classes.fullField} label="Observações" variant="outlined" multiline rows={3} value={form.description} onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))} />
      </Box>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Cancelar</Button>
      <Button color="primary" variant="contained" onClick={onSave}>Salvar</Button>
    </DialogActions>
  </Dialog>
);

const AccountDialog = ({ open, onClose, form, setForm, onSave, editing, classes }) => (
  <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
    <DialogTitle>{editing ? "Editar conta" : "Nova conta"}</DialogTitle>
    <DialogContent>
      <Box className={classes.formGrid}>
        <TextField className={classes.fullField} label="Nome" variant="outlined" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
        <TextField select label="Tipo" variant="outlined" value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value }))}>
          {accountTypes.map(type => <MenuItem key={type.value} value={type.value}>{type.label}</MenuItem>)}
        </TextField>
        <TextField label="Saldo inicial" variant="outlined" value={form.openingBalance} onChange={e => setForm(prev => ({ ...prev, openingBalance: e.target.value }))} />
        <TextField label="Banco" variant="outlined" value={form.bankName} onChange={e => setForm(prev => ({ ...prev, bankName: e.target.value }))} />
        <TextField label="Número da conta" variant="outlined" value={form.accountNumber} onChange={e => setForm(prev => ({ ...prev, accountNumber: e.target.value }))} />
      </Box>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Cancelar</Button>
      <Button color="primary" variant="contained" onClick={onSave}>Salvar</Button>
    </DialogActions>
  </Dialog>
);

const CategoryDialog = ({ open, onClose, form, setForm, onSave, editing, classes }) => (
  <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
    <DialogTitle>{editing ? "Editar categoria" : "Nova categoria"}</DialogTitle>
    <DialogContent>
      <Box className={classes.formGrid}>
        <TextField className={classes.fullField} label="Nome" variant="outlined" value={form.name} onChange={e => setForm(prev => ({ ...prev, name: e.target.value }))} />
        <TextField select label="Tipo" variant="outlined" value={form.type} onChange={e => setForm(prev => ({ ...prev, type: e.target.value }))}>
          <MenuItem value="expense">Despesa</MenuItem>
          <MenuItem value="income">Receita</MenuItem>
          <MenuItem value="both">Ambos</MenuItem>
        </TextField>
        <TextField label="Cor" type="color" variant="outlined" value={form.color} onChange={e => setForm(prev => ({ ...prev, color: e.target.value }))} />
      </Box>
    </DialogContent>
    <DialogActions>
      <Button onClick={onClose}>Cancelar</Button>
      <Button color="primary" variant="contained" onClick={onSave}>Salvar</Button>
    </DialogActions>
  </Dialog>
);

export default FinancialControl;
