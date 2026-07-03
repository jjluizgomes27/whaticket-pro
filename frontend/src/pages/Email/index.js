import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Drawer,
  FormControl,
  FormControlLabel,
  IconButton,
  InputLabel,
  InputAdornment,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  TextField,
  Tooltip,
  Typography
} from "@material-ui/core";
import { makeStyles } from "@material-ui/core/styles";
import AddIcon from "@material-ui/icons/Add";
import AttachFileIcon from "@material-ui/icons/AttachFile";
import CloseIcon from "@material-ui/icons/Close";
import DeleteIcon from "@material-ui/icons/Delete";
import EmailIcon from "@material-ui/icons/Email";
import FormatAlignCenterIcon from "@material-ui/icons/FormatAlignCenter";
import FormatAlignLeftIcon from "@material-ui/icons/FormatAlignLeft";
import FormatAlignRightIcon from "@material-ui/icons/FormatAlignRight";
import FormatBoldIcon from "@material-ui/icons/FormatBold";
import FormatColorTextIcon from "@material-ui/icons/FormatColorText";
import FormatItalicIcon from "@material-ui/icons/FormatItalic";
import FormatListBulletedIcon from "@material-ui/icons/FormatListBulleted";
import FormatListNumberedIcon from "@material-ui/icons/FormatListNumbered";
import FormatQuoteIcon from "@material-ui/icons/FormatQuote";
import FormatUnderlinedIcon from "@material-ui/icons/FormatUnderlined";
import InsertLinkIcon from "@material-ui/icons/InsertLink";
import InboxIcon from "@material-ui/icons/Inbox";
import LabelIcon from "@material-ui/icons/Label";
import MarkunreadIcon from "@material-ui/icons/Markunread";
import RefreshIcon from "@material-ui/icons/Refresh";
import SearchIcon from "@material-ui/icons/Search";
import SendIcon from "@material-ui/icons/Send";
import StarIcon from "@material-ui/icons/Star";
import StarBorderIcon from "@material-ui/icons/StarBorder";
import RedoIcon from "@material-ui/icons/Redo";
import UndoIcon from "@material-ui/icons/Undo";
import { toast } from "react-toastify";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import { AuthContext } from "../../context/Auth/AuthContext";

const useStyles = makeStyles((theme) => ({
  root: {
    height: "calc(100vh - 64px)",
    display: "grid",
    gridTemplateColumns: "240px minmax(360px, 1fr) minmax(360px, 46%)",
    background: theme.palette.type === "dark" ? "#111827" : "#f6f8fc",
    overflow: "hidden"
  },
  sidebar: {
    padding: 14,
    borderRight: `1px solid ${theme.palette.divider}`,
    background: theme.palette.type === "dark" ? "#111827" : "#eef3fb"
  },
  composeButton: {
    height: 56,
    borderRadius: 18,
    justifyContent: "flex-start",
    paddingLeft: 18,
    marginBottom: 18,
    background: theme.palette.type === "dark" ? "#274472" : "#c2e7ff",
    color: theme.palette.type === "dark" ? "#fff" : "#001d35",
    textTransform: "none",
    fontWeight: 700,
    "&:hover": {
      background: theme.palette.type === "dark" ? "#315487" : "#b3ddfb"
    }
  },
  folderItem: {
    borderRadius: "0 18px 18px 0",
    height: 38,
    paddingLeft: 12,
    "&.Mui-selected": {
      background: theme.palette.type === "dark" ? "#22324d" : "#d3e3fd"
    }
  },
  folderText: {
    "& span": {
      fontSize: 14,
      fontWeight: 600
    }
  },
  accountCard: {
    marginTop: 18,
    padding: 12,
    borderRadius: 12,
    background: theme.palette.type === "dark" ? "#172033" : "#fff",
    border: `1px solid ${theme.palette.divider}`
  },
  labelHeader: {
    marginTop: 18,
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "0 8px"
  },
  labelItem: {
    borderRadius: "0 18px 18px 0",
    height: 38,
    paddingLeft: 12,
    "&.Mui-selected": {
      background: theme.palette.type === "dark" ? "#22324d" : "#e8eaed"
    }
  },
  labelDropActive: {
    background: theme.palette.type === "dark" ? "#23436b !important" : "#d3e3fd !important",
    boxShadow: "inset 3px 0 0 #1a73e8"
  },
  labelSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
    marginRight: 8,
    flex: "0 0 auto"
  },
  labelChip: {
    display: "inline-flex",
    alignItems: "center",
    maxWidth: 120,
    height: 20,
    borderRadius: 4,
    padding: "0 6px",
    fontSize: 11,
    fontWeight: 600,
    color: theme.palette.type === "dark" ? "#e5e7eb" : "#3c4043",
    background: theme.palette.type === "dark" ? "#263244" : "#eef0f1",
    whiteSpace: "nowrap",
    overflow: "hidden",
    textOverflow: "ellipsis"
  },
  labelChips: {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    flex: "0 0 auto"
  },
  labelSelect: {
    minWidth: 190,
    marginRight: 8,
    "& .MuiSelect-select": {
      paddingTop: 8,
      paddingBottom: 8
    }
  },
  listPane: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    borderRight: `1px solid ${theme.palette.divider}`,
    background: theme.palette.type === "dark" ? "#0f172a" : "#fff"
  },
  topbar: {
    height: 64,
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 16px",
    borderBottom: `1px solid ${theme.palette.divider}`,
    background: theme.palette.type === "dark" ? "#111827" : "#fff"
  },
  search: {
    flex: 1,
    "& .MuiOutlinedInput-root": {
      borderRadius: 22,
      background: theme.palette.type === "dark" ? "#1f2937" : "#eef3fb"
    }
  },
  messageList: {
    overflowY: "auto",
    flex: 1
  },
  messageRow: {
    minHeight: 52,
    borderBottom: `1px solid ${theme.palette.divider}`,
    display: "grid",
    gridTemplateColumns: "34px 32px minmax(110px, 170px) minmax(0, 1fr) 76px",
    alignItems: "center",
    gap: 8,
    padding: "0 12px",
    cursor: "pointer",
    background: theme.palette.type === "dark" ? "#111827" : "#fff",
    "&:hover": {
      boxShadow: "inset 3px 0 0 #1a73e8",
      background: theme.palette.type === "dark" ? "#1f2937" : "#f5f8ff"
    }
  },
  unreadRow: {
    background: theme.palette.type === "dark" ? "#162033" : "#f2f6ff",
    "& $sender, & $subject": {
      fontWeight: 800
    }
  },
  selectedRow: {
    boxShadow: "inset 3px 0 0 #1a73e8",
    background: theme.palette.type === "dark" ? "#1f2937" : "#e8f0fe"
  },
  sender: {
    fontSize: 14,
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis"
  },
  subjectLine: {
    display: "flex",
    minWidth: 0,
    gap: 4,
    alignItems: "baseline"
  },
  subject: {
    fontSize: 14,
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis"
  },
  snippet: {
    fontSize: 13,
    color: theme.palette.text.secondary,
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis"
  },
  time: {
    fontSize: 12,
    textAlign: "right",
    color: theme.palette.text.secondary
  },
  reader: {
    display: "flex",
    flexDirection: "column",
    minWidth: 0,
    background: theme.palette.type === "dark" ? "#0b1120" : "#fff"
  },
  readerHeader: {
    padding: "22px 28px 14px",
    borderBottom: `1px solid ${theme.palette.divider}`
  },
  readerBody: {
    padding: "24px 32px",
    overflowY: "auto",
    lineHeight: 1.55,
    whiteSpace: "pre-wrap",
    fontSize: 15
  },
  emptyState: {
    height: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "column",
    gap: 12,
    color: theme.palette.text.secondary
  },
  composerPaper: {
    width: 720,
    maxWidth: "calc(100vw - 32px)",
    height: "100vh",
    padding: 0,
    display: "flex",
    flexDirection: "column",
    background: theme.palette.type === "dark" ? "#111827" : "#fff"
  },
  composerHeader: {
    height: 44,
    flex: "0 0 44px",
    background: theme.palette.type === "dark" ? "#1f2937" : "#f2f6fc",
    padding: "0 14px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between"
  },
  composerBody: {
    padding: "12px 16px 0",
    display: "flex",
    flexDirection: "column",
    gap: 8,
    flex: 1,
    minHeight: 0
  },
  composerField: {
    "& .MuiInputBase-root": {
      fontSize: 14
    }
  },
  richEditorShell: {
    flex: 1,
    minHeight: 260,
    display: "flex",
    flexDirection: "column",
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 4,
    overflow: "hidden",
    background: theme.palette.type === "dark" ? "#0f172a" : "#fff"
  },
  richEditor: {
    flex: 1,
    minHeight: 260,
    padding: "18px 20px",
    overflowY: "auto",
    outline: "none",
    fontFamily: "Arial, Helvetica, sans-serif",
    fontSize: 14,
    lineHeight: 1.55,
    color: theme.palette.text.primary,
    "&:empty:before": {
      content: "'Escreva sua mensagem'",
      color: theme.palette.text.secondary,
      pointerEvents: "none"
    },
    "& a": {
      color: "#1a73e8",
      textDecoration: "underline"
    },
    "& blockquote": {
      margin: "8px 0 8px 14px",
      paddingLeft: 12,
      borderLeft: "3px solid #dadce0",
      color: theme.palette.text.secondary
    }
  },
  composerToolbar: {
    minHeight: 44,
    padding: "5px 8px",
    display: "flex",
    alignItems: "center",
    gap: 4,
    flexWrap: "wrap",
    borderTop: `1px solid ${theme.palette.divider}`,
    background: theme.palette.type === "dark" ? "#111827" : "#f8fafd"
  },
  toolbarSelect: {
    minWidth: 112,
    height: 32,
    fontSize: 13,
    "& .MuiSelect-select": {
      paddingTop: 7,
      paddingBottom: 7
    }
  },
  toolbarColor: {
    width: 28,
    height: 28,
    padding: 0,
    border: "none",
    background: "transparent",
    cursor: "pointer"
  },
  attachmentList: {
    display: "flex",
    flexWrap: "wrap",
    gap: 8,
    padding: "6px 0 2px"
  },
  attachmentChip: {
    maxWidth: 220
  },
  composerFooter: {
    flex: "0 0 auto",
    padding: "10px 0 12px",
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    borderTop: `1px solid ${theme.palette.divider}`
  },
  mobileFallback: {
    [theme.breakpoints.down("sm")]: {
      gridTemplateColumns: "72px minmax(0, 1fr)",
      "& $reader": {
        display: "none"
      },
      "& $sidebar": {
        padding: 8
      },
      "& $folderText": {
        display: "none"
      },
      "& $labelHeader": {
        display: "none"
      },
      "& $labelItem": {
        paddingLeft: 12
      },
      "& $labelItem .MuiListItemText-root": {
        display: "none"
      },
      "& $composeButton": {
        minWidth: 52,
        width: 52,
        paddingLeft: 0,
        justifyContent: "center"
      },
      "& $accountCard": {
        display: "none"
      }
    }
  }
}));

const folders = [
  { id: "inbox", label: "Caixa de entrada", icon: <InboxIcon />, countKey: "inbox" },
  { id: "unread", label: "Nao lidos", icon: <MarkunreadIcon />, countKey: "unread" },
  { id: "starred", label: "Com estrela", icon: <StarIcon />, countKey: "starred" },
  { id: "sent", label: "Enviados", icon: <SendIcon />, countKey: "sent" }
];

const emptyAccount = {
  name: "",
  email: "",
  username: "",
  password: "",
  imapHost: "",
  imapPort: 993,
  imapSecure: true,
  smtpHost: "",
  smtpPort: 465,
  smtpSecure: true,
  fromName: "",
  signature: "",
  syncEnabled: true,
  syncIntervalMinutes: 5,
  userIds: [],
  queueIds: []
};

const emptyLabel = {
  name: "",
  color: "#5f6368",
  parentId: ""
};

const getMessageLabels = (message) => (
  (message?.messageLabels || [])
    .map((item) => item.label)
    .filter(Boolean)
);

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  });
};

const formatAddress = (items) => {
  if (!items || !items.length) return "";
  return items.map((item) => item.name ? `${item.name} <${item.address}>` : item.address).join(", ");
};

const emptyComposer = {
  to: "",
  cc: "",
  bcc: "",
  subject: "",
  body: "",
  html: ""
};

const escapeHtml = (value = "") => value
  .replace(/&/g, "&amp;")
  .replace(/</g, "&lt;")
  .replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;")
  .replace(/'/g, "&#039;");

const textToHtml = (value = "") => escapeHtml(value).replace(/\n/g, "<br>");

const stripHtml = (value = "") => {
  if (!value) return "";
  const container = document.createElement("div");
  container.innerHTML = value;
  return container.innerText || container.textContent || "";
};

const hasEditorContent = (html = "") => {
  const normalized = html
    .replace(/<br\s*\/?>/gi, "")
    .replace(/&nbsp;/g, " ")
    .replace(/<[^>]+>/g, "")
    .trim();
  return Boolean(normalized);
};

const formatFileSize = (size = 0) => {
  if (!size) return "0 KB";
  if (size < 1024 * 1024) return `${Math.max(1, Math.round(size / 1024))} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
};

const Email = () => {
  const classes = useStyles();
  const { user, socket } = useContext(AuthContext);
  const isAdmin = user?.profile === "admin";
  const [accounts, setAccounts] = useState([]);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [availableQueues, setAvailableQueues] = useState([]);
  const [accountId, setAccountId] = useState("");
  const [folder, setFolder] = useState("inbox");
  const [searchParam, setSearchParam] = useState("");
  const [messages, setMessages] = useState([]);
  const [labels, setLabels] = useState([]);
  const [counts, setCounts] = useState({});
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [accountForm, setAccountForm] = useState(emptyAccount);
  const [labelDialogOpen, setLabelDialogOpen] = useState(false);
  const [labelForm, setLabelForm] = useState(emptyLabel);
  const [dragOverLabelId, setDragOverLabelId] = useState(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [composer, setComposer] = useState(emptyComposer);
  const [composerAttachments, setComposerAttachments] = useState([]);
  const editorRef = useRef(null);
  const attachmentInputRef = useRef(null);

  const activeAccount = useMemo(
    () => accounts.find((account) => String(account.id) === String(accountId)),
    [accounts, accountId]
  );

  const activeLabelId = useMemo(
    () => folder.startsWith("label:") ? folder.replace("label:", "") : "",
    [folder]
  );

  const loadAccounts = useCallback(async () => {
    try {
      const { data } = await api.get("/email/accounts");
      setAccounts(data);
      const selectedAccountExists = data.some((account) => String(account.id) === String(accountId));
      if (data.length && (!accountId || !selectedAccountExists)) {
        setAccountId(String(data[0].id));
      }
      if (!data.length) {
        setAccountId("");
      }
    } catch (err) {
      toastError(err);
    }
  }, [accountId]);

  const loadAccessOptions = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const [usersResponse, queuesResponse] = await Promise.all([
        api.get("/users/list"),
        api.get("/queue")
      ]);
      setAvailableUsers(usersResponse.data || []);
      setAvailableQueues(queuesResponse.data || []);
    } catch (err) {
      toastError(err);
    }
  }, [isAdmin]);

  const loadLabels = useCallback(async () => {
    try {
      const { data } = await api.get("/email/labels");
      setLabels(data || []);
    } catch (err) {
      toastError(err);
    }
  }, []);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/email/messages", {
        params: {
          folder: activeLabelId ? "label" : folder,
          labelId: activeLabelId || undefined,
          accountId: accountId || undefined,
          searchParam,
          limit: 60
        }
      });
      setMessages(data.records || []);
      setCounts(data.counts || {});
      if (data.labels) {
        setLabels(data.labels);
      }
      if (selected && !data.records?.some((message) => message.id === selected.id)) {
        setSelected(null);
      }
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [folder, activeLabelId, accountId, searchParam, selected]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  useEffect(() => {
    loadLabels();
  }, [loadLabels]);

  useEffect(() => {
    if (settingsOpen && isAdmin) {
      loadAccessOptions();
    }
  }, [settingsOpen, isAdmin, loadAccessOptions]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    if (!socket || !user?.companyId) return undefined;
    const eventName = `company-${user.companyId}-email`;
    const handler = () => {
      loadAccounts();
      loadLabels();
      loadMessages();
    };
    socket.on(eventName, handler);
    return () => socket.off(eventName, handler);
  }, [socket, user, loadAccounts, loadLabels, loadMessages]);

  const openMessage = async (message) => {
    try {
      const { data } = await api.get(`/email/messages/${message.id}`);
      setSelected(data);
      setMessages((current) => current.map((item) => item.id === data.id ? data : item));
    } catch (err) {
      toastError(err);
    }
  };

  const handleSync = async () => {
    if (!accountId) {
      toast.info("Cadastre uma conta de email em Conexoes primeiro.");
      return;
    }
    setSyncing(true);
    try {
      const { data } = await api.post(`/email/accounts/${accountId}/sync`, { limit: 60 });
      toast.success(`${data.imported || 0} email(s) importado(s).`);
      await loadMessages();
      await loadAccounts();
    } catch (err) {
      toastError(err);
    } finally {
      setSyncing(false);
    }
  };

  const saveAccount = async () => {
    if (!isAdmin) {
      toast.error("Apenas administradores podem configurar contas de email.");
      return;
    }
    try {
      const payload = {
        ...accountForm,
        imapPort: Number(accountForm.imapPort || 993),
        smtpPort: Number(accountForm.smtpPort || 465),
        syncIntervalMinutes: Number(accountForm.syncIntervalMinutes || 5),
        userIds: (accountForm.userIds || []).map(Number),
        queueIds: (accountForm.queueIds || []).map(Number)
      };
      const { data } = accountForm.id
        ? await api.put(`/email/accounts/${accountForm.id}`, payload)
        : await api.post("/email/accounts", payload);
      toast.success("Conta de email salva.");
      setSettingsOpen(false);
      setAccountForm(emptyAccount);
      await loadAccounts();
      setAccountId(String(data.id));
    } catch (err) {
      toastError(err);
    }
  };

  const editAccount = (account) => {
    if (!isAdmin) return;
    setAccountForm({
      ...emptyAccount,
      ...account,
      password: "",
      userIds: (account.users || []).map((item) => String(item.id)),
      queueIds: (account.queues || []).map((item) => String(item.id))
    });
    setSettingsOpen(true);
  };

  const testAccount = async (account) => {
    if (!isAdmin) return;
    try {
      await api.post(`/email/accounts/${account.id}/test`);
      toast.success("IMAP e SMTP conectaram com sucesso.");
      await loadAccounts();
    } catch (err) {
      toastError(err);
    }
  };

  const deleteAccount = async (account) => {
    if (!isAdmin) return;
    try {
      await api.delete(`/email/accounts/${account.id}`);
      toast.success("Conta removida.");
      setSelected(null);
      await loadAccounts();
      await loadMessages();
    } catch (err) {
      toastError(err);
    }
  };

  const openLabelDialog = (label) => {
    setLabelForm(label
      ? {
        id: label.id,
        name: label.name || "",
        color: label.color || "#5f6368",
        parentId: label.parentId ? String(label.parentId) : ""
      }
      : { ...emptyLabel });
    setLabelDialogOpen(true);
  };

  const saveLabel = async () => {
    try {
      const payload = {
        name: labelForm.name,
        color: labelForm.color || "#5f6368",
        parentId: labelForm.parentId ? Number(labelForm.parentId) : null
      };
      const { data } = labelForm.id
        ? await api.put(`/email/labels/${labelForm.id}`, payload)
        : await api.post("/email/labels", payload);
      toast.success("Marcador salvo.");
      setLabelDialogOpen(false);
      setLabelForm({ ...emptyLabel });
      await loadLabels();
      setFolder(`label:${data.id}`);
    } catch (err) {
      toastError(err);
    }
  };

  const deleteLabelItem = async (label, event) => {
    event.stopPropagation();
    if (!window.confirm(`Excluir o marcador "${label.name}"?`)) return;
    try {
      await api.delete(`/email/labels/${label.id}`);
      toast.success("Marcador removido.");
      if (folder === `label:${label.id}`) {
        setFolder("inbox");
      }
      await loadLabels();
      await loadMessages();
    } catch (err) {
      toastError(err);
    }
  };

  const applyLabelToMessage = async (message, labelId) => {
    if (!message || !labelId) return;
    try {
      const { data } = await api.post(`/email/messages/${message.id}/labels`, {
        labelIds: [Number(labelId)]
      });
      setMessages((current) => current.map((item) => item.id === data.id ? data : item));
      if (selected?.id === data.id) setSelected(data);
      await loadLabels();
      toast.success("Email adicionado ao marcador.");
    } catch (err) {
      toastError(err);
    }
  };

  const removeLabelFromSelected = async (message, labelId, event) => {
    if (event) event.stopPropagation();
    try {
      const { data } = await api.delete(`/email/messages/${message.id}/labels/${labelId}`);
      setMessages((current) => current.map((item) => item.id === data.id ? data : item));
      if (selected?.id === data.id) setSelected(data);
      await loadLabels();
      toast.success("Marcador removido do email.");
    } catch (err) {
      toastError(err);
    }
  };

  const handleDragStart = (message, event) => {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/plain", String(message.id));
  };

  const handleDropOnLabel = async (label, event) => {
    event.preventDefault();
    const messageId = event.dataTransfer.getData("text/plain");
    setDragOverLabelId(null);
    if (!messageId) return;
    const message = messages.find((item) => String(item.id) === String(messageId)) || { id: messageId };
    await applyLabelToMessage(message, label.id);
  };

  const toggleStar = async (message, event) => {
    event.stopPropagation();
    try {
      const { data } = await api.patch(`/email/messages/${message.id}/star`, {
        starred: !message.starred
      });
      setMessages((current) => current.map((item) => item.id === data.id ? data : item));
      if (selected?.id === data.id) setSelected(data);
    } catch (err) {
      toastError(err);
    }
  };

  useEffect(() => {
    if (!composerOpen || !editorRef.current) return;
    editorRef.current.innerHTML = composer.html || textToHtml(composer.body || "");
    setTimeout(() => {
      editorRef.current?.focus();
    }, 80);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [composerOpen]);

  const syncEditorState = () => {
    const html = editorRef.current?.innerHTML || "";
    const body = editorRef.current?.innerText || "";
    setComposer((current) => ({
      ...current,
      html: hasEditorContent(html) ? html : "",
      body
    }));
  };

  const runEditorCommand = (command, value = null) => {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    syncEditorState();
  };

  const createEditorLink = () => {
    const url = window.prompt("Cole o link:");
    if (!url) return;
    const normalizedUrl = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    runEditorCommand("createLink", normalizedUrl);
  };

  const addAttachments = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    const accepted = [];
    const maxFileSize = 25 * 1024 * 1024;

    files.forEach((file) => {
      if (file.size > maxFileSize) {
        toast.error(`${file.name} excede 25 MB.`);
        return;
      }
      accepted.push(file);
    });

    setComposerAttachments((current) => {
      const next = [...current, ...accepted].slice(0, 10);
      if (current.length + accepted.length > 10) {
        toast.info("Foram mantidos no maximo 10 anexos.");
      }
      return next;
    });

    event.target.value = "";
  };

  const removeAttachment = (index) => {
    setComposerAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index));
  };

  const sendMessage = async () => {
    if (!accountId) {
      toast.info("Selecione uma conta de email.");
      return;
    }
    const html = editorRef.current?.innerHTML || composer.html || "";
    const body = editorRef.current?.innerText || composer.body || "";

    try {
      const formData = new FormData();
      formData.append("accountId", String(Number(accountId)));
      formData.append("to", composer.to || "");
      formData.append("cc", composer.cc || "");
      formData.append("bcc", composer.bcc || "");
      formData.append("subject", composer.subject || "");
      formData.append("body", body || stripHtml(html));
      formData.append("html", hasEditorContent(html) ? html : "");
      composerAttachments.forEach((file) => {
        formData.append("attachments", file);
      });

      await api.post("/email/send", formData);
      toast.success("Email enviado.");
      setComposerOpen(false);
      setComposer(emptyComposer);
      setComposerAttachments([]);
      if (editorRef.current) {
        editorRef.current.innerHTML = "";
      }
      setFolder("sent");
      await loadMessages();
    } catch (err) {
      toastError(err);
    }
  };

  const replyToSelected = () => {
    if (!selected) return;
    setComposer({
      to: selected.fromEmail || "",
      cc: "",
      bcc: "",
      subject: selected.subject?.startsWith("Re:") ? selected.subject : `Re: ${selected.subject || ""}`,
      body: `\n\n--- Mensagem original ---\n${selected.text || selected.snippet || ""}`,
      html: `<br><br><blockquote>${textToHtml(selected.text || selected.snippet || "")}</blockquote>`
    });
    setComposerAttachments([]);
    setComposerOpen(true);
  };

  const openNewComposer = () => {
    setComposer(emptyComposer);
    setComposerAttachments([]);
    if (editorRef.current) {
      editorRef.current.innerHTML = "";
    }
    setComposerOpen(true);
  };

  return (
    <div className={`${classes.root} ${classes.mobileFallback}`}>
      <aside className={classes.sidebar}>
        <Button
          fullWidth
          className={classes.composeButton}
          startIcon={<AddIcon />}
          onClick={openNewComposer}
        >
          Escrever
        </Button>

        <List dense disablePadding>
          {folders.map((item) => (
            <ListItem
              button
              key={item.id}
              selected={folder === item.id}
              className={classes.folderItem}
              onClick={() => setFolder(item.id)}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText className={classes.folderText} primary={item.label} />
              <Typography variant="caption">{counts[item.countKey] || ""}</Typography>
            </ListItem>
          ))}
        </List>

        <div className={classes.labelHeader}>
          <Typography variant="subtitle2">Marcadores</Typography>
          <Tooltip title="Novo marcador">
            <IconButton size="small" onClick={() => openLabelDialog()}>
              <AddIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </div>

        <List dense disablePadding>
          {labels.map((label) => (
            <ListItem
              button
              key={label.id}
              selected={folder === `label:${label.id}`}
              className={[
                classes.labelItem,
                dragOverLabelId === label.id ? classes.labelDropActive : ""
              ].join(" ")}
              style={{ paddingLeft: label.parentId ? 28 : 12 }}
              onClick={() => setFolder(`label:${label.id}`)}
              onDoubleClick={() => openLabelDialog(label)}
              onDragEnter={(event) => {
                event.preventDefault();
                setDragOverLabelId(label.id);
              }}
              onDragOver={(event) => {
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
              }}
              onDragLeave={() => setDragOverLabelId(null)}
              onDrop={(event) => handleDropOnLabel(label, event)}
            >
              <ListItemIcon>
                <Box display="flex" alignItems="center">
                  <span className={classes.labelSwatch} style={{ background: label.color || "#5f6368" }} />
                  <LabelIcon fontSize="small" style={{ color: label.color || "#5f6368" }} />
                </Box>
              </ListItemIcon>
              <ListItemText className={classes.folderText} primary={label.name} />
              <Typography variant="caption">{label.messagesCount || ""}</Typography>
              <Tooltip title="Excluir marcador">
                <IconButton size="small" onClick={(event) => deleteLabelItem(label, event)}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </ListItem>
          ))}
        </List>

        <div className={classes.accountCard}>
          <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
            <Typography variant="subtitle2">Contas</Typography>
          </Box>
          <Select
            fullWidth
            value={accountId}
            displayEmpty
            onChange={(event) => setAccountId(event.target.value)}
          >
            <MenuItem value="">Todas as contas</MenuItem>
            {accounts.map((account) => (
              <MenuItem key={account.id} value={String(account.id)}>
                {account.name || account.email}
              </MenuItem>
            ))}
          </Select>
          {activeAccount && (
            <Box mt={1.5}>
              <Typography variant="caption" color="textSecondary">
                {activeAccount.status || "DISCONNECTED"}
              </Typography>
              {activeAccount.lastError && (
                <Typography variant="caption" color="error" display="block">
                  {activeAccount.lastError}
                </Typography>
              )}
            </Box>
          )}
          {!accounts.length && !isAdmin && (
            <Box mt={1.5}>
              <Typography variant="caption" color="textSecondary">
                Nenhuma conta de email foi liberada para seu usuario ou fila.
              </Typography>
            </Box>
          )}
        </div>
      </aside>

      <section className={classes.listPane}>
        <div className={classes.topbar}>
          <TextField
            className={classes.search}
            size="small"
            variant="outlined"
            placeholder="Pesquisar email"
            value={searchParam}
            onChange={(event) => setSearchParam(event.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon />
                </InputAdornment>
              )
            }}
          />
          <Tooltip title="Sincronizar IMAP">
            <span>
              <IconButton onClick={handleSync} disabled={syncing || !accountId}>
                {syncing ? <CircularProgress size={22} /> : <RefreshIcon />}
              </IconButton>
            </span>
          </Tooltip>
        </div>

        <div className={classes.messageList}>
          {loading ? (
            <div className={classes.emptyState}>
              <CircularProgress />
            </div>
          ) : messages.length === 0 ? (
            <div className={classes.emptyState}>
              <EmailIcon fontSize="large" />
              <Typography>
                {accounts.length
                  ? "Nenhum email nesta caixa."
                  : isAdmin
                    ? "Cadastre uma conta de email em Conexoes para comecar."
                    : "Nenhuma conta de email foi liberada para seu usuario ou fila."}
              </Typography>
              {accounts.length ? (
                <Button color="primary" onClick={handleSync}>Sincronizar agora</Button>
              ) : null}
            </div>
          ) : (
            messages.map((message) => {
              const messageLabels = getMessageLabels(message);
              return (
              <div
                key={message.id}
                className={[
                  classes.messageRow,
                  !message.read ? classes.unreadRow : "",
                  selected?.id === message.id ? classes.selectedRow : ""
                ].join(" ")}
                draggable
                onDragStart={(event) => handleDragStart(message, event)}
                onClick={() => openMessage(message)}
              >
                <Checkbox size="small" checked={selected?.id === message.id} />
                <IconButton size="small" onClick={(event) => toggleStar(message, event)}>
                  {message.starred ? <StarIcon style={{ color: "#f4b400" }} /> : <StarBorderIcon />}
                </IconButton>
                <Typography className={classes.sender}>
                  {message.direction === "outbound" ? formatAddress(message.to) || "Enviado" : message.fromName || message.fromEmail || "Email"}
                </Typography>
                <div className={classes.subjectLine}>
                  <Typography className={classes.subject}>{message.subject || "(sem assunto)"}</Typography>
                  {messageLabels.length > 0 && (
                    <span className={classes.labelChips}>
                      {messageLabels.slice(0, 2).map((label) => (
                        <span
                          key={label.id}
                          className={classes.labelChip}
                          style={{ borderLeft: `4px solid ${label.color || "#5f6368"}` }}
                        >
                          {label.name}
                        </span>
                      ))}
                      {messageLabels.length > 2 && (
                        <span className={classes.labelChip}>+{messageLabels.length - 2}</span>
                      )}
                    </span>
                  )}
                  <Typography className={classes.snippet}>- {message.snippet}</Typography>
                </div>
                <Typography className={classes.time}>{formatDate(message.sentAt || message.createdAt)}</Typography>
              </div>
              );
            })
          )}
        </div>
      </section>

      <section className={classes.reader}>
        {!selected ? (
          <div className={classes.emptyState}>
            <Avatar>
              <EmailIcon />
            </Avatar>
            <Typography>Selecione um email para ler.</Typography>
          </div>
        ) : (
          <>
            <div className={classes.readerHeader}>
              <Box display="flex" alignItems="flex-start" justifyContent="space-between">
                <Box minWidth={0}>
                  <Typography variant="h5">{selected.subject || "(sem assunto)"}</Typography>
                  {getMessageLabels(selected).length > 0 && (
                    <Box display="flex" flexWrap="wrap" mt={1} style={{ gap: 6 }}>
                      {getMessageLabels(selected).map((label) => (
                        <Chip
                          key={label.id}
                          size="small"
                          label={label.name}
                          onDelete={(event) => removeLabelFromSelected(selected, label.id, event)}
                          style={{ borderLeft: `4px solid ${label.color || "#5f6368"}` }}
                        />
                      ))}
                    </Box>
                  )}
                  <Box display="flex" alignItems="center" mt={2}>
                    <Avatar style={{ marginRight: 12 }}>
                      {(selected.fromName || selected.fromEmail || "E").slice(0, 1).toUpperCase()}
                    </Avatar>
                    <Box minWidth={0}>
                      <Typography variant="subtitle2">
                        {selected.direction === "outbound" ? activeAccount?.email : selected.fromName || selected.fromEmail}
                      </Typography>
                      <Typography variant="caption" color="textSecondary">
                        Para: {formatAddress(selected.to)}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
                <Box display="flex" alignItems="center">
                  <Select
                    className={classes.labelSelect}
                    value=""
                    displayEmpty
                    onChange={(event) => applyLabelToMessage(selected, event.target.value)}
                  >
                    <MenuItem value="">Adicionar ao marcador</MenuItem>
                    {labels.map((label) => (
                      <MenuItem key={label.id} value={String(label.id)}>
                        {label.name}
                      </MenuItem>
                    ))}
                  </Select>
                  <Tooltip title="Responder">
                    <IconButton onClick={replyToSelected}>
                      <SendIcon />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Estrela">
                    <IconButton onClick={(event) => toggleStar(selected, event)}>
                      {selected.starred ? <StarIcon style={{ color: "#f4b400" }} /> : <StarBorderIcon />}
                    </IconButton>
                  </Tooltip>
                </Box>
              </Box>
            </div>
            <div className={classes.readerBody}>
              {selected.text || selected.snippet || "Este email nao possui corpo em texto."}
            </div>
          </>
        )}
      </section>

      <Drawer anchor="right" open={composerOpen} onClose={() => setComposerOpen(false)}>
        <Paper className={classes.composerPaper} square>
          <div className={classes.composerHeader}>
            <Typography variant="subtitle2">Nova mensagem</Typography>
            <IconButton size="small" onClick={() => setComposerOpen(false)}>
              <CloseIcon fontSize="small" />
            </IconButton>
          </div>
          <div className={classes.composerBody}>
            <Select
              value={accountId}
              displayEmpty
              onChange={(event) => setAccountId(event.target.value)}
              className={classes.composerField}
            >
              <MenuItem value="">Selecione uma conta</MenuItem>
              {accounts.map((account) => (
                <MenuItem key={account.id} value={String(account.id)}>
                  {account.name} - {account.email}
                </MenuItem>
              ))}
            </Select>
            <TextField className={classes.composerField} label="Para" value={composer.to} onChange={(event) => setComposer({ ...composer, to: event.target.value })} />
            <TextField className={classes.composerField} label="Cc" value={composer.cc} onChange={(event) => setComposer({ ...composer, cc: event.target.value })} />
            <TextField className={classes.composerField} label="Bcc" value={composer.bcc} onChange={(event) => setComposer({ ...composer, bcc: event.target.value })} />
            <TextField className={classes.composerField} label="Assunto" value={composer.subject} onChange={(event) => setComposer({ ...composer, subject: event.target.value })} />

            <div className={classes.richEditorShell}>
              <div
                ref={editorRef}
                className={classes.richEditor}
                contentEditable
                suppressContentEditableWarning
                onInput={syncEditorState}
                onBlur={syncEditorState}
              />

              {composerAttachments.length > 0 && (
                <div className={classes.attachmentList}>
                  {composerAttachments.map((file, index) => (
                    <Chip
                      key={`${file.name}-${file.size}-${file.lastModified}-${index}`}
                      className={classes.attachmentChip}
                      icon={<AttachFileIcon />}
                      label={`${file.name} (${formatFileSize(file.size)})`}
                      onDelete={() => removeAttachment(index)}
                      size="small"
                    />
                  ))}
                </div>
              )}

              <div className={classes.composerToolbar}>
                <Tooltip title="Desfazer">
                  <IconButton size="small" onClick={() => runEditorCommand("undo")}>
                    <UndoIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Refazer">
                  <IconButton size="small" onClick={() => runEditorCommand("redo")}>
                    <RedoIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Select
                  className={classes.toolbarSelect}
                  defaultValue="Arial"
                  onChange={(event) => runEditorCommand("fontName", event.target.value)}
                >
                  <MenuItem value="Arial">Sans Serif</MenuItem>
                  <MenuItem value="Georgia">Georgia</MenuItem>
                  <MenuItem value="Times New Roman">Times</MenuItem>
                  <MenuItem value="Courier New">Monospace</MenuItem>
                  <MenuItem value="Verdana">Verdana</MenuItem>
                </Select>
                <Select
                  className={classes.toolbarSelect}
                  defaultValue="3"
                  onChange={(event) => runEditorCommand("fontSize", event.target.value)}
                >
                  <MenuItem value="2">Pequena</MenuItem>
                  <MenuItem value="3">Normal</MenuItem>
                  <MenuItem value="4">Media</MenuItem>
                  <MenuItem value="5">Grande</MenuItem>
                </Select>
                <Tooltip title="Negrito">
                  <IconButton size="small" onClick={() => runEditorCommand("bold")}>
                    <FormatBoldIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Italico">
                  <IconButton size="small" onClick={() => runEditorCommand("italic")}>
                    <FormatItalicIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Sublinhado">
                  <IconButton size="small" onClick={() => runEditorCommand("underline")}>
                    <FormatUnderlinedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Cor do texto">
                  <IconButton size="small" component="label">
                    <FormatColorTextIcon fontSize="small" />
                    <input
                      hidden
                      type="color"
                      onChange={(event) => runEditorCommand("foreColor", event.target.value)}
                    />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Alinhar a esquerda">
                  <IconButton size="small" onClick={() => runEditorCommand("justifyLeft")}>
                    <FormatAlignLeftIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Centralizar">
                  <IconButton size="small" onClick={() => runEditorCommand("justifyCenter")}>
                    <FormatAlignCenterIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Alinhar a direita">
                  <IconButton size="small" onClick={() => runEditorCommand("justifyRight")}>
                    <FormatAlignRightIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Lista com marcadores">
                  <IconButton size="small" onClick={() => runEditorCommand("insertUnorderedList")}>
                    <FormatListBulletedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Lista numerada">
                  <IconButton size="small" onClick={() => runEditorCommand("insertOrderedList")}>
                    <FormatListNumberedIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Citacao">
                  <IconButton size="small" onClick={() => runEditorCommand("formatBlock", "blockquote")}>
                    <FormatQuoteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Inserir link">
                  <IconButton size="small" onClick={createEditorLink}>
                    <InsertLinkIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Tooltip title="Anexar arquivo">
                  <IconButton size="small" onClick={() => attachmentInputRef.current?.click()}>
                    <AttachFileIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <input
                  hidden
                  multiple
                  ref={attachmentInputRef}
                  type="file"
                  onChange={addAttachments}
                />
              </div>
            </div>

            <Box className={classes.composerFooter}>
              <Button
                color="primary"
                variant="contained"
                startIcon={<SendIcon />}
                onClick={sendMessage}
              >
                Enviar
              </Button>
              <Tooltip title="Descartar">
                <IconButton onClick={() => setComposerOpen(false)}>
                  <DeleteIcon />
                </IconButton>
              </Tooltip>
            </Box>
          </div>
        </Paper>
      </Drawer>

      <Dialog open={labelDialogOpen} onClose={() => setLabelDialogOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle>{labelForm.id ? "Editar marcador" : "Novo marcador"}</DialogTitle>
        <DialogContent dividers>
          <Typography variant="body2" color="textSecondary" gutterBottom>
            Insira um novo nome para o marcador:
          </Typography>
          <TextField
            fullWidth
            autoFocus
            variant="outlined"
            value={labelForm.name}
            onChange={(event) => setLabelForm({ ...labelForm, name: event.target.value })}
          />
          <Box display="grid" gridTemplateColumns="120px 1fr" gridGap={16} alignItems="center" mt={2}>
            <TextField
              label="Cor"
              type="color"
              value={labelForm.color}
              onChange={(event) => setLabelForm({ ...labelForm, color: event.target.value })}
              InputLabelProps={{ shrink: true }}
            />
            <Select
              fullWidth
              displayEmpty
              value={labelForm.parentId}
              onChange={(event) => setLabelForm({ ...labelForm, parentId: event.target.value })}
            >
              <MenuItem value="">Organizar marcador em</MenuItem>
              {labels
                .filter((label) => String(label.id) !== String(labelForm.id || ""))
                .map((label) => (
                  <MenuItem key={label.id} value={String(label.id)}>
                    {label.name}
                  </MenuItem>
                ))}
            </Select>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setLabelForm({ ...emptyLabel }); setLabelDialogOpen(false); }}>
            Cancelar
          </Button>
          <Button
            color="primary"
            variant="contained"
            onClick={saveLabel}
            disabled={!labelForm.name.trim()}
          >
            {labelForm.id ? "Salvar" : "Criar"}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={settingsOpen && isAdmin} onClose={() => setSettingsOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle>Canal Email IMAP/SMTP</DialogTitle>
        <DialogContent dividers>
          <Box display="grid" gridTemplateColumns="1fr 1fr" gridGap={14}>
            <TextField label="Nome da conta" value={accountForm.name} onChange={(event) => setAccountForm({ ...accountForm, name: event.target.value })} />
            <TextField label="Email" value={accountForm.email} onChange={(event) => setAccountForm({ ...accountForm, email: event.target.value })} />
            <TextField label="Usuario" value={accountForm.username} onChange={(event) => setAccountForm({ ...accountForm, username: event.target.value })} />
            <TextField label="Senha ou app password" type="password" value={accountForm.password} onChange={(event) => setAccountForm({ ...accountForm, password: event.target.value })} />
            <TextField label="Servidor IMAP" value={accountForm.imapHost} onChange={(event) => setAccountForm({ ...accountForm, imapHost: event.target.value })} />
            <TextField label="Porta IMAP" type="number" value={accountForm.imapPort} onChange={(event) => setAccountForm({ ...accountForm, imapPort: event.target.value })} />
            <FormControlLabel
              control={<Checkbox checked={!!accountForm.imapSecure} onChange={(event) => setAccountForm({ ...accountForm, imapSecure: event.target.checked })} />}
              label="IMAP SSL/TLS"
            />
            <Box />
            <TextField label="Servidor SMTP" value={accountForm.smtpHost} onChange={(event) => setAccountForm({ ...accountForm, smtpHost: event.target.value })} />
            <TextField label="Porta SMTP" type="number" value={accountForm.smtpPort} onChange={(event) => setAccountForm({ ...accountForm, smtpPort: event.target.value })} />
            <FormControlLabel
              control={<Checkbox checked={!!accountForm.smtpSecure} onChange={(event) => setAccountForm({ ...accountForm, smtpSecure: event.target.checked })} />}
              label="SMTP SSL/TLS"
            />
            <FormControlLabel
              control={<Checkbox checked={!!accountForm.syncEnabled} onChange={(event) => setAccountForm({ ...accountForm, syncEnabled: event.target.checked })} />}
              label="Sincronizacao automatica"
            />
            <TextField label="Nome do remetente" value={accountForm.fromName} onChange={(event) => setAccountForm({ ...accountForm, fromName: event.target.value })} />
            <TextField label="Intervalo de sync em minutos" type="number" value={accountForm.syncIntervalMinutes} onChange={(event) => setAccountForm({ ...accountForm, syncIntervalMinutes: event.target.value })} />
            <Box gridColumn="1 / -1" mt={1}>
              <Divider style={{ margin: "8px 0" }} />
              <Typography variant="subtitle2">Permissoes de operacao</Typography>
              <Typography variant="caption" color="textSecondary">
                Selecione usuarios diretos e/ou filas. Usuarios vinculados as filas selecionadas tambem podem operar esta conta.
              </Typography>
            </Box>
            <FormControl variant="outlined" margin="dense" fullWidth>
              <InputLabel shrink>Usuarios autorizados</InputLabel>
              <Select
                multiple
                displayEmpty
                value={accountForm.userIds || []}
                onChange={(event) => setAccountForm({ ...accountForm, userIds: event.target.value })}
                renderValue={(selected) => selected.length
                  ? selected
                    .map((id) => availableUsers.find((item) => String(item.id) === String(id))?.name || id)
                    .join(", ")
                  : "Nenhum usuario direto"}
              >
                {availableUsers.map((item) => (
                  <MenuItem key={item.id} value={String(item.id)}>
                    {item.name} - {item.email}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl variant="outlined" margin="dense" fullWidth>
              <InputLabel shrink>Filas autorizadas</InputLabel>
              <Select
                multiple
                displayEmpty
                value={accountForm.queueIds || []}
                onChange={(event) => setAccountForm({ ...accountForm, queueIds: event.target.value })}
                renderValue={(selected) => selected.length
                  ? selected
                    .map((id) => availableQueues.find((item) => String(item.id) === String(id))?.name || id)
                    .join(", ")
                  : "Nenhuma fila"}
              >
                {availableQueues.map((item) => (
                  <MenuItem key={item.id} value={String(item.id)}>
                    {item.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
          <Box mt={2}>
            <TextField
              fullWidth
              label="Assinatura"
              multiline
              minRows={3}
              variant="outlined"
              value={accountForm.signature}
              onChange={(event) => setAccountForm({ ...accountForm, signature: event.target.value })}
            />
          </Box>

          {!!accounts.length && (
            <Box mt={3}>
              <Typography variant="subtitle2">Contas cadastradas</Typography>
              <Divider style={{ margin: "8px 0" }} />
              {accounts.map((account) => (
                <Box key={account.id} display="flex" alignItems="center" justifyContent="space-between" py={1}>
                  <Box display="flex" alignItems="center">
                    <Badge color={account.status === "CONNECTED" ? "primary" : "secondary"} variant="dot">
                      <Avatar><EmailIcon /></Avatar>
                    </Badge>
                    <Box ml={2}>
                      <Typography variant="body2">{account.name} - {account.email}</Typography>
                      <Typography variant="caption" color="textSecondary">{account.status}</Typography>
                      <Typography variant="caption" color="textSecondary" display="block">
                        Usuarios: {(account.users || []).map((item) => item.name).join(", ") || "nenhum direto"} | Filas: {(account.queues || []).map((item) => item.name).join(", ") || "nenhuma"}
                      </Typography>
                    </Box>
                  </Box>
                  <Box>
                    <Button size="small" onClick={() => editAccount(account)}>Editar</Button>
                    <Button size="small" onClick={() => testAccount(account)}>Testar</Button>
                    <IconButton size="small" onClick={() => deleteAccount(account)}>
                      <DeleteIcon fontSize="small" />
                    </IconButton>
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => { setAccountForm(emptyAccount); setSettingsOpen(false); }}>Cancelar</Button>
          <Button color="primary" variant="contained" onClick={saveAccount}>
            Salvar conta
          </Button>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default Email;
