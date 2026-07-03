import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  ListItemText,
  MenuItem,
  Paper,
  Select,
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
import CancelOutlinedIcon from "@material-ui/icons/CancelOutlined";
import DeleteOutlineIcon from "@material-ui/icons/DeleteOutline";
import EditIcon from "@material-ui/icons/Edit";
import EmailOutlinedIcon from "@material-ui/icons/EmailOutlined";
import ImageOutlinedIcon from "@material-ui/icons/ImageOutlined";
import PauseCircleOutlineIcon from "@material-ui/icons/PauseCircleOutline";
import PlayCircleOutlineIcon from "@material-ui/icons/PlayCircleOutline";
import RefreshIcon from "@material-ui/icons/Refresh";
import SearchIcon from "@material-ui/icons/Search";
import SendIcon from "@material-ui/icons/Send";
import VisibilityIcon from "@material-ui/icons/Visibility";
import {
  Bar,
  BarChart,
  CartesianGrid,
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
import ConfirmationModal from "../../components/ConfirmationModal";
import api from "../../services/api";
import toastError from "../../errors/toastError";
import usePermissions from "../../hooks/usePermissions";
import { AuthContext } from "../../context/Auth/AuthContext";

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
    justifyContent: "space-between",
    gap: theme.spacing(1),
    alignItems: "center",
    flexWrap: "wrap",
    marginBottom: theme.spacing(2)
  },
  search: {
    width: 320,
    maxWidth: "100%"
  },
  metrics: {
    display: "grid",
    gridTemplateColumns: "repeat(4, minmax(160px, 1fr))",
    gap: theme.spacing(1.5),
    marginBottom: theme.spacing(2),
    [theme.breakpoints.down("sm")]: {
      gridTemplateColumns: "repeat(2, minmax(140px, 1fr))"
    }
  },
  metric: {
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    padding: theme.spacing(1.5),
    minHeight: 86,
    background: theme.palette.type === "dark" ? "#172033" : "#fff"
  },
  metricValue: {
    fontWeight: 800,
    fontSize: 24,
    lineHeight: 1.1,
    marginTop: theme.spacing(0.75)
  },
  contentGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr) 360px",
    gap: theme.spacing(2),
    [theme.breakpoints.down("md")]: {
      gridTemplateColumns: "1fr"
    }
  },
  tableWrap: {
    overflowX: "auto"
  },
  statusChip: {
    fontWeight: 700
  },
  editorGrid: {
    display: "grid",
    gridTemplateColumns: "minmax(420px, 1fr) minmax(320px, 42%)",
    gap: theme.spacing(2),
    [theme.breakpoints.down("sm")]: {
      gridTemplateColumns: "1fr"
    }
  },
  editorPanel: {
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    padding: theme.spacing(2),
    background: theme.palette.type === "dark" ? "#111827" : "#fbfcfe"
  },
  previewFrame: {
    width: "100%",
    height: 560,
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    background: "#fff"
  },
  tagToolbar: {
    display: "flex",
    flexWrap: "wrap",
    gap: theme.spacing(0.75),
    marginTop: theme.spacing(1),
    marginBottom: theme.spacing(1)
  },
  imagePreview: {
    maxWidth: "100%",
    maxHeight: 160,
    borderRadius: 8,
    border: `1px solid ${theme.palette.divider}`,
    objectFit: "cover"
  },
  chartPanel: {
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: 8,
    padding: theme.spacing(2),
    minHeight: 250,
    background: theme.palette.type === "dark" ? "#172033" : "#fff"
  }
}));

const statusLabels = {
  INATIVA: "Rascunho",
  PROGRAMADA: "Programada",
  EM_ANDAMENTO: "Em andamento",
  PAUSADA: "Pausada",
  CANCELADA: "Cancelada",
  FINALIZADA: "Finalizada"
};

const statusColors = {
  INATIVA: "default",
  PROGRAMADA: "primary",
  EM_ANDAMENTO: "primary",
  PAUSADA: "default",
  CANCELADA: "secondary",
  FINALIZADA: "primary"
};

const initialForm = {
  name: "",
  subject: "",
  preheader: "",
  bodyText: "",
  html: "<h2>Olá, {primeiro-nome}</h2><p>Escreva aqui o conteúdo da sua campanha.</p><p><strong>Chamada para ação:</strong> responda este email para saber mais.</p>",
  imageUrl: "",
  imageName: "",
  status: "INATIVA",
  scheduledAt: "",
  emailsPerHour: 120,
  onlyActiveContacts: true,
  tagIds: [],
  accountId: "",
  userId: "",
  queueId: ""
};

const variableTags = [
  "{nome}",
  "{primeiro-nome}",
  "{email}",
  "{numero}",
  "{cidade}",
  "{segmento}",
  "{situacao}",
  "{fantasia}",
  "{cnpj-cpf}",
  "{data}",
  "{hora}",
  "{saudacao}"
];

const toLocalInput = (value) => {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const replacePreviewVars = (html, sample = {}) => {
  const name = sample.name || "Maria Cliente";
  const firstName = name.split(" ")[0] || name;
  const replacements = {
    "{nome}": name,
    "{primeiro-nome}": firstName,
    "{email}": sample.email || "cliente@email.com",
    "{numero}": sample.number || "11999990000",
    "{cidade}": sample.city || "São Paulo",
    "{segmento}": sample.segment || "Varejo",
    "{situacao}": "Ativo",
    "{fantasia}": "Cliente Exemplo",
    "{cnpj-cpf}": "00.000.000/0001-00",
    "{data}": new Date().toLocaleDateString("pt-BR"),
    "{hora}": new Date().toLocaleTimeString("pt-BR"),
    "{saudacao}": "Bom dia"
  };
  return Object.entries(replacements).reduce((acc, [key, value]) => acc.split(key).join(value), html || "");
};

const buildPreviewHtml = (form, sample) => {
  const html = replacePreviewVars(form.html || form.bodyText || "", sample);
  const preheader = replacePreviewVars(form.preheader || "", sample);
  const image = form.imageUrl
    ? `<tr><td style="padding:0"><img src="${form.imageUrl}" alt="${form.imageName || "Imagem"}" style="display:block;width:100%;max-width:680px;border:0;border-radius:16px 16px 0 0" /></td></tr>`
    : "";

  if (/<html[\s>]/i.test(html)) return html;

  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f4f7fb;font-family:Arial,Helvetica,sans-serif;color:#172033"><div style="display:none;max-height:0;overflow:hidden;opacity:0">${preheader}</div><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:28px 12px;background:#f4f7fb"><tr><td align="center"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:680px;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e6ebf2">${image}<tr><td style="padding:32px;font-size:16px;line-height:1.62">${html}</td></tr></table></td></tr></table></body></html>`;
};

const Metric = ({ label, value }) => {
  const classes = useStyles();
  return (
    <div className={classes.metric}>
      <Typography variant="caption" color="textSecondary">{label}</Typography>
      <div className={classes.metricValue}>{value}</div>
    </div>
  );
};

const CampaignEditor = ({
  open,
  onClose,
  onSaved,
  campaign,
  accounts,
  tags,
  queues,
  users,
  canCreate,
  canEdit
}) => {
  const classes = useStyles();
  const fileInputRef = useRef(null);
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [audience, setAudience] = useState({ count: 0, sample: [] });

  const editable = campaign ? canEdit : canCreate;

  useEffect(() => {
    if (!open) return;
    if (campaign) {
      setForm({
        ...initialForm,
        ...campaign,
        accountId: campaign.accountId || "",
        userId: campaign.userId || "",
        queueId: campaign.queueId || "",
        tagIds: Array.isArray(campaign.tagIds) ? campaign.tagIds : [],
        scheduledAt: toLocalInput(campaign.scheduledAt)
      });
    } else {
      setForm({
        ...initialForm,
        accountId: accounts[0]?.id || ""
      });
    }
  }, [accounts, campaign, open]);

  const fetchAudience = useCallback(async () => {
    try {
      const { data } = await api.post("/email-marketing/preview-audience", {
        tagIds: form.tagIds,
        onlyActiveContacts: form.onlyActiveContacts
      });
      setAudience(data);
    } catch (err) {
      toastError(err);
    }
  }, [form.onlyActiveContacts, form.tagIds]);

  useEffect(() => {
    if (open) fetchAudience();
  }, [fetchAudience, open]);

  const setField = (field) => (event) => {
    const value = event?.target?.type === "checkbox" ? event.target.checked : event.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const insertAtEnd = (value) => {
    setForm((prev) => ({ ...prev, html: `${prev.html || ""}${value}` }));
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    setUploading(true);
    try {
      const { data } = await api.post("/email-marketing/assets/images", body);
      setForm((prev) => ({
        ...prev,
        imageUrl: data.url,
        imageName: data.name,
        html: `${prev.html || ""}<p><img src="${data.url}" alt="${data.name}" style="max-width:100%;border-radius:12px" /></p>`
      }));
      toast.success("Imagem inserida na campanha.");
    } catch (err) {
      toastError(err);
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  const handleSave = async () => {
    if (!editable) return;
    if (!form.name || !form.subject || !form.accountId) {
      toast.error("Informe nome, assunto e conta de email.");
      return;
    }

    const payload = {
      ...form,
      accountId: Number(form.accountId),
      userId: form.userId ? Number(form.userId) : undefined,
      queueId: form.queueId ? Number(form.queueId) : null,
      emailsPerHour: Number(form.emailsPerHour || 1),
      scheduledAt: form.scheduledAt || null
    };

    setSaving(true);
    try {
      if (campaign?.id) {
        await api.put(`/email-marketing/${campaign.id}`, payload);
      } else {
        await api.post("/email-marketing", payload);
      }
      toast.success("Campanha de email salva.");
      onSaved();
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  const tagNameById = useMemo(() => {
    return tags.reduce((acc, tag) => {
      acc[tag.id] = tag.name;
      return acc;
    }, {});
  }, [tags]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>{campaign ? "Editar Email Marketing" : "Nova Campanha de Email"}</DialogTitle>
      <DialogContent dividers>
        <div className={classes.editorGrid}>
          <div className={classes.editorPanel}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={6}>
                <TextField label="Nome da campanha" value={form.name} onChange={setField("name")} fullWidth variant="outlined" disabled={!editable} />
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl variant="outlined" fullWidth disabled={!editable}>
                  <InputLabel>Conta de envio</InputLabel>
                  <Select value={form.accountId} onChange={setField("accountId")} label="Conta de envio">
                    {accounts.map((account) => (
                      <MenuItem key={account.id} value={account.id}>{account.name} - {account.email}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField label="Assunto" value={form.subject} onChange={setField("subject")} fullWidth variant="outlined" disabled={!editable} />
              </Grid>
              <Grid item xs={12}>
                <TextField label="Preheader" value={form.preheader} onChange={setField("preheader")} fullWidth variant="outlined" disabled={!editable} helperText="Texto curto que aparece depois do assunto em muitos clientes de email." />
              </Grid>
              <Grid item xs={12} md={4}>
                <FormControl variant="outlined" fullWidth disabled={!editable}>
                  <InputLabel>Status</InputLabel>
                  <Select value={form.status} onChange={setField("status")} label="Status">
                    <MenuItem value="INATIVA">Rascunho</MenuItem>
                    <MenuItem value="PROGRAMADA">Programada</MenuItem>
                    <MenuItem value="PAUSADA">Pausada</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField label="Agendar para" type="datetime-local" value={form.scheduledAt} onChange={setField("scheduledAt")} fullWidth variant="outlined" disabled={!editable} InputLabelProps={{ shrink: true }} />
              </Grid>
              <Grid item xs={12} md={4}>
                <TextField label="Emails por hora" type="number" value={form.emailsPerHour} onChange={setField("emailsPerHour")} fullWidth variant="outlined" disabled={!editable} inputProps={{ min: 1, max: 5000 }} />
              </Grid>
              <Grid item xs={12} md={6}>
                <FormControl variant="outlined" fullWidth disabled={!editable}>
                  <InputLabel>Tags dos contatos</InputLabel>
                  <Select
                    multiple
                    value={form.tagIds}
                    onChange={setField("tagIds")}
                    label="Tags dos contatos"
                    renderValue={(selected) => (
                      <Box display="flex" flexWrap="wrap" style={{ gap: 4 }}>
                        {selected.length ? selected.map((id) => <Chip key={id} size="small" label={tagNameById[id] || id} />) : "Todos com email"}
                      </Box>
                    )}
                  >
                    {tags.map((tag) => (
                      <MenuItem key={tag.id} value={tag.id}>
                        <Checkbox checked={form.tagIds.indexOf(tag.id) > -1} />
                        <ListItemText primary={tag.name} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl variant="outlined" fullWidth disabled={!editable}>
                  <InputLabel>Setor</InputLabel>
                  <Select value={form.queueId || ""} onChange={setField("queueId")} label="Setor">
                    <MenuItem value="">Nenhum</MenuItem>
                    {queues.map((queue) => <MenuItem key={queue.id} value={queue.id}>{queue.name}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={3}>
                <FormControl variant="outlined" fullWidth disabled={!editable}>
                  <InputLabel>Responsável</InputLabel>
                  <Select value={form.userId || ""} onChange={setField("userId")} label="Responsável">
                    <MenuItem value="">Atual</MenuItem>
                    {users.map((user) => <MenuItem key={user.id} value={user.id}>{user.name}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" style={{ gap: 8 }}>
                  <Chip color="primary" label={`${audience.count || 0} contatos com email válido`} />
                  <Chip label={form.onlyActiveContacts ? "Somente contatos ativos" : "Inclui inativos"} onClick={() => editable && setForm((prev) => ({ ...prev, onlyActiveContacts: !prev.onlyActiveContacts }))} />
                </Box>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="subtitle2">Tags para personalização</Typography>
                <div className={classes.tagToolbar}>
                  {variableTags.map((tag) => (
                    <Chip key={tag} size="small" label={tag} onClick={() => editable && insertAtEnd(tag)} />
                  ))}
                </div>
              </Grid>
              <Grid item xs={12}>
                <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleUpload} />
                <Box display="flex" alignItems="center" flexWrap="wrap" style={{ gap: 8 }}>
                  <Button startIcon={uploading ? <CircularProgress size={16} /> : <ImageOutlinedIcon />} variant="outlined" onClick={() => fileInputRef.current?.click()} disabled={!editable || uploading}>
                    Inserir imagem
                  </Button>
                  {form.imageName && <Chip label={form.imageName} onDelete={editable ? () => setForm((prev) => ({ ...prev, imageUrl: "", imageName: "" })) : undefined} />}
                </Box>
              </Grid>
              {form.imageUrl && (
                <Grid item xs={12}>
                  <img src={form.imageUrl} alt={form.imageName || "preview"} className={classes.imagePreview} />
                </Grid>
              )}
              <Grid item xs={12}>
                <TextField label="HTML da campanha" value={form.html} onChange={setField("html")} fullWidth variant="outlined" multiline minRows={12} disabled={!editable} />
              </Grid>
              <Grid item xs={12}>
                <TextField label="Versão texto simples" value={form.bodyText} onChange={setField("bodyText")} fullWidth variant="outlined" multiline minRows={4} disabled={!editable} />
              </Grid>
            </Grid>
          </div>
          <div>
            <Box mb={1}>
              <Typography variant="subtitle1"><strong>Pré-visualização</strong></Typography>
              <Typography variant="caption" color="textSecondary">Renderizada com dados de exemplo da audiência.</Typography>
            </Box>
            <iframe title="preview-email-marketing" className={classes.previewFrame} sandbox="" srcDoc={buildPreviewHtml(form, audience.sample?.[0])} />
          </div>
        </div>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
        <Button color="primary" variant="contained" onClick={handleSave} disabled={!editable || saving}>
          {saving ? <CircularProgress size={20} /> : "Salvar"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

const RecipientsDialog = ({ campaign, open, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [recipients, setRecipients] = useState([]);

  const fetchRecipients = useCallback(async () => {
    if (!campaign?.id) return;
    setLoading(true);
    try {
      const { data } = await api.get(`/email-marketing/${campaign.id}/recipients`);
      setRecipients(data.records || []);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [campaign]);

  useEffect(() => {
    if (open) fetchRecipients();
  }, [fetchRecipients, open]);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>Destinatários - {campaign?.name}</DialogTitle>
      <DialogContent dividers>
        {loading ? (
          <CircularProgress size={24} />
        ) : (
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Nome</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Enviado em</TableCell>
                <TableCell>Erro</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {recipients.map((recipient) => (
                <TableRow key={recipient.id}>
                  <TableCell>{recipient.name}</TableCell>
                  <TableCell>{recipient.email}</TableCell>
                  <TableCell>{recipient.status}</TableCell>
                  <TableCell>{recipient.sentAt ? new Date(recipient.sentAt).toLocaleString("pt-BR") : "-"}</TableCell>
                  <TableCell>{recipient.lastError || "-"}</TableCell>
                </TableRow>
              ))}
              {!recipients.length && (
                <TableRow>
                  <TableCell colSpan={5}>Nenhum destinatário encontrado.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
};

const EmailMarketing = () => {
  const classes = useStyles();
  const { hasPermission } = usePermissions();
  const { user, socket } = useContext(AuthContext);
  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState("");
  const [campaigns, setCampaigns] = useState([]);
  const [summary, setSummary] = useState({ totals: {}, byStatus: [] });
  const [accounts, setAccounts] = useState([]);
  const [tags, setTags] = useState([]);
  const [queues, setQueues] = useState([]);
  const [users, setUsers] = useState([]);
  const [editorOpen, setEditorOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [deletingCampaign, setDeletingCampaign] = useState(null);
  const [recipientsOpen, setRecipientsOpen] = useState(false);
  const [recipientsCampaign, setRecipientsCampaign] = useState(null);

  const canView = hasPermission("email-marketing.view");
  const canCreate = hasPermission("email-marketing.create");
  const canEdit = hasPermission("email-marketing.edit");
  const canDelete = hasPermission("email-marketing.delete");

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const [{ data }, summaryResponse] = await Promise.all([
        api.get("/email-marketing", { params: { searchParam } }),
        api.get("/email-marketing/summary")
      ]);
      setCampaigns(data.records || []);
      setSummary(summaryResponse.data || { totals: {}, byStatus: [] });
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }, [searchParam]);

  const fetchLookups = useCallback(async () => {
    try {
      const [accountsRes, tagsRes, queuesRes, usersRes] = await Promise.all([
        api.get("/email/accounts"),
        api.get("/tags/list"),
        api.get("/queue"),
        api.get("/users/list")
      ]);
      setAccounts(accountsRes.data || []);
      setTags(tagsRes.data || []);
      setQueues(queuesRes.data || []);
      setUsers(usersRes.data || []);
    } catch (err) {
      toastError(err);
    }
  }, []);

  useEffect(() => {
    if (!canView) return;
    fetchLookups();
  }, [canView, fetchLookups]);

  useEffect(() => {
    if (!canView) return;
    const timer = setTimeout(fetchCampaigns, 350);
    return () => clearTimeout(timer);
  }, [canView, fetchCampaigns]);

  useEffect(() => {
    if (!socket || !user?.companyId) return undefined;
    const event = `company-${user.companyId}-email-marketing`;
    const handler = () => fetchCampaigns();
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [fetchCampaigns, socket, user]);

  const openEditor = (campaign = null) => {
    setSelectedCampaign(campaign);
    setEditorOpen(true);
  };

  const closeEditor = () => {
    setSelectedCampaign(null);
    setEditorOpen(false);
  };

  const handleAction = async (campaign, action) => {
    try {
      await api.post(`/email-marketing/${campaign.id}/${action}`);
      toast.success("Status da campanha atualizado.");
      fetchCampaigns();
    } catch (err) {
      toastError(err);
    }
  };

  const handleDelete = async () => {
    if (!deletingCampaign) return;
    try {
      await api.delete(`/email-marketing/${deletingCampaign.id}`);
      toast.success("Campanha removida.");
      setDeletingCampaign(null);
      fetchCampaigns();
    } catch (err) {
      toastError(err);
    }
  };

  const openRecipients = (campaign) => {
    setRecipientsCampaign(campaign);
    setRecipientsOpen(true);
  };

  if (!canView) return <ForbiddenPage />;

  return (
    <MainContainer>
      <ConfirmationModal
        title={deletingCampaign ? `Excluir ${deletingCampaign.name}?` : ""}
        open={!!deletingCampaign}
        onClose={() => setDeletingCampaign(null)}
        onConfirm={handleDelete}
      >
        Esta ação remove a campanha e o histórico de destinatários dela.
      </ConfirmationModal>
      <CampaignEditor
        open={editorOpen}
        onClose={closeEditor}
        onSaved={fetchCampaigns}
        campaign={selectedCampaign}
        accounts={accounts}
        tags={tags}
        queues={queues}
        users={users}
        canCreate={canCreate}
        canEdit={canEdit}
      />
      <RecipientsDialog open={recipientsOpen} campaign={recipientsCampaign} onClose={() => setRecipientsOpen(false)} />

      <MainHeader className={classes.header}>
        <Title>Email Marketing</Title>
        <MainHeaderButtonsWrapper>
          <Button variant="outlined" color="primary" startIcon={<RefreshIcon />} onClick={fetchCampaigns}>
            Atualizar
          </Button>
          {canCreate && (
            <Button variant="contained" color="primary" startIcon={<AddIcon />} onClick={() => openEditor()}>
              Nova campanha
            </Button>
          )}
        </MainHeaderButtonsWrapper>
      </MainHeader>

      <Paper className={classes.rootPaper}>
        <div className={classes.metrics}>
          <Metric label="Campanhas" value={summary.totals?.total || 0} />
          <Metric label="Destinatários" value={summary.totals?.recipients || 0} />
          <Metric label="Emails enviados" value={summary.totals?.sent || 0} />
          <Metric label="Falhas" value={summary.totals?.failed || 0} />
        </div>

        <div className={classes.contentGrid}>
          <div>
            <div className={classes.toolbar}>
              <TextField
                className={classes.search}
                variant="outlined"
                size="small"
                placeholder="Buscar campanha, assunto ou status"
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
            </div>

            <div className={classes.tableWrap}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Campanha</TableCell>
                    <TableCell>Conta</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell>Envio</TableCell>
                    <TableCell>Resultado</TableCell>
                    <TableCell align="right">Ações</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRowSkeleton columns={6} />
                  ) : campaigns.map((campaign) => (
                    <TableRow key={campaign.id}>
                      <TableCell>
                        <Typography variant="body2"><strong>{campaign.name}</strong></Typography>
                        <Typography variant="caption" color="textSecondary">{campaign.subject}</Typography>
                      </TableCell>
                      <TableCell>{campaign.account?.email || "-"}</TableCell>
                      <TableCell>
                        <Chip
                          size="small"
                          className={classes.statusChip}
                          color={statusColors[campaign.status] || "default"}
                          label={statusLabels[campaign.status] || campaign.status}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{campaign.emailsPerHour || 0}/hora</Typography>
                        <Typography variant="caption" color="textSecondary">
                          {campaign.scheduledAt ? new Date(campaign.scheduledAt).toLocaleString("pt-BR") : "imediato"}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{campaign.sentCount || 0}/{campaign.totalRecipients || 0} enviados</Typography>
                        <Typography variant="caption" color="textSecondary">{campaign.failedCount || 0} falhas</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Tooltip title="Destinatários">
                          <IconButton size="small" onClick={() => openRecipients(campaign)}>
                            <VisibilityIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {canEdit && (
                          <Tooltip title="Editar">
                            <IconButton size="small" onClick={() => openEditor(campaign)}>
                              <EditIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {canEdit && ["PAUSADA", "INATIVA", "CANCELADA"].includes(campaign.status) && (
                          <Tooltip title="Programar/Reiniciar">
                            <IconButton size="small" onClick={() => handleAction(campaign, "restart")}>
                              <PlayCircleOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {canEdit && campaign.status === "EM_ANDAMENTO" && (
                          <Tooltip title="Pausar">
                            <IconButton size="small" onClick={() => handleAction(campaign, "pause")}>
                              <PauseCircleOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {canEdit && ["PROGRAMADA", "EM_ANDAMENTO", "PAUSADA"].includes(campaign.status) && (
                          <Tooltip title="Cancelar">
                            <IconButton size="small" onClick={() => handleAction(campaign, "cancel")}>
                              <CancelOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                        {canDelete && (
                          <Tooltip title="Excluir">
                            <IconButton size="small" onClick={() => setDeletingCampaign(campaign)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!loading && !campaigns.length && (
                    <TableRow>
                      <TableCell colSpan={6}>
                        <Box display="flex" alignItems="center" style={{ gap: 8 }} py={3}>
                          <EmailOutlinedIcon />
                          <Typography>Nenhuma campanha de email cadastrada.</Typography>
                        </Box>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className={classes.chartPanel}>
            <Typography variant="subtitle1"><strong>Status das campanhas</strong></Typography>
            <Box height={210} mt={2}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.byStatus || []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="status" tickFormatter={(value) => statusLabels[value] || value} fontSize={11} />
                  <YAxis allowDecimals={false} />
                  <RechartsTooltip labelFormatter={(value) => statusLabels[value] || value} />
                  <Bar dataKey="count" fill="#2563eb" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </Box>
            <Box display="flex" flexDirection="column" style={{ gap: 8 }} mt={2}>
              <Chip icon={<SendIcon />} label="Envio controlado por limite/hora" />
              <Chip icon={<ImageOutlinedIcon />} label="Imagem, HTML e preview" />
              <Chip icon={<EmailOutlinedIcon />} label="Usa contatos com email válido" />
            </Box>
          </div>
        </div>
      </Paper>
    </MainContainer>
  );
};

export default EmailMarketing;
