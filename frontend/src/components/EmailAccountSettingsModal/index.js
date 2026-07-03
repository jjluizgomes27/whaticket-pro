import React, { useCallback, useEffect, useState } from "react";
import {
  Avatar,
  Badge,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  Typography
} from "@material-ui/core";
import DeleteIcon from "@material-ui/icons/Delete";
import EmailIcon from "@material-ui/icons/Email";
import { toast } from "react-toastify";

import api from "../../services/api";
import toastError from "../../errors/toastError";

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

const buildFormFromAccount = (account) => ({
  ...emptyAccount,
  ...account,
  password: "",
  userIds: (account?.users || []).map((item) => String(item.id)),
  queueIds: (account?.queues || []).map((item) => String(item.id))
});

const EmailAccountSettingsModal = ({ open, onClose, accountToEdit, onChanged }) => {
  const [accounts, setAccounts] = useState([]);
  const [availableUsers, setAvailableUsers] = useState([]);
  const [availableQueues, setAvailableQueues] = useState([]);
  const [accountForm, setAccountForm] = useState(emptyAccount);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadAccounts = useCallback(async () => {
    const { data } = await api.get("/email/accounts", { params: { manage: 1 } });
    setAccounts(data || []);
    return data || [];
  }, []);

  const loadAccessOptions = useCallback(async () => {
    const [usersResponse, queuesResponse] = await Promise.all([
      api.get("/users/list"),
      api.get("/queue")
    ]);
    setAvailableUsers(usersResponse.data || []);
    setAvailableQueues(queuesResponse.data || []);
  }, []);

  useEffect(() => {
    if (!open) return;

    let mounted = true;
    const load = async () => {
      setLoading(true);
      try {
        const [accountsData] = await Promise.all([
          loadAccounts(),
          loadAccessOptions()
        ]);
        if (!mounted) return;

        const editingAccount = accountToEdit
          ? accountsData.find((item) => Number(item.id) === Number(accountToEdit.id)) || accountToEdit
          : null;

        setAccountForm(editingAccount ? buildFormFromAccount(editingAccount) : { ...emptyAccount });
      } catch (err) {
        toastError(err);
      } finally {
        if (mounted) setLoading(false);
      }
    };

    load();

    return () => {
      mounted = false;
    };
  }, [accountToEdit, loadAccessOptions, loadAccounts, open]);

  const handleClose = () => {
    setAccountForm({ ...emptyAccount });
    onClose();
  };

  const refreshAfterChange = async (changedAccount) => {
    await loadAccounts();
    if (onChanged) onChanged(changedAccount);
  };

  const saveAccount = async () => {
    setSaving(true);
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
      await refreshAfterChange(data);
      handleClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  const editAccount = (account) => {
    setAccountForm(buildFormFromAccount(account));
  };

  const testAccount = async (account) => {
    try {
      await api.post(`/email/accounts/${account.id}/test`);
      toast.success("IMAP e SMTP conectaram com sucesso.");
      await refreshAfterChange(account);
    } catch (err) {
      toastError(err);
    }
  };

  const deleteAccount = async (account) => {
    if (!window.confirm(`Remover a conta "${account.name || account.email}"?`)) return;

    try {
      await api.delete(`/email/accounts/${account.id}`);
      toast.success("Conta removida.");
      if (Number(accountForm.id) === Number(account.id)) {
        setAccountForm({ ...emptyAccount });
      }
      await refreshAfterChange(account);
    } catch (err) {
      toastError(err);
    }
  };

  const selectedUserNames = (selected) => selected
    .map((id) => availableUsers.find((item) => String(item.id) === String(id))?.name || id)
    .join(", ");

  const selectedQueueNames = (selected) => selected
    .map((id) => availableQueues.find((item) => String(item.id) === String(id))?.name || id)
    .join(", ");

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>{accountForm.id ? "Editar conexao de email" : "Nova conexao de email"}</DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid item xs={12} md={6}>
            <TextField label="Nome da conta" value={accountForm.name} onChange={(event) => setAccountForm({ ...accountForm, name: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField label="Email" value={accountForm.email} onChange={(event) => setAccountForm({ ...accountForm, email: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField label="Usuario" value={accountForm.username} onChange={(event) => setAccountForm({ ...accountForm, username: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField label="Senha ou app password" type="password" value={accountForm.password} onChange={(event) => setAccountForm({ ...accountForm, password: event.target.value })} fullWidth variant="outlined" margin="dense" helperText={accountForm.id ? "Preencha apenas para alterar a senha." : ""} />
          </Grid>
          <Grid item xs={12} md={8}>
            <TextField label="Servidor IMAP" value={accountForm.imapHost} onChange={(event) => setAccountForm({ ...accountForm, imapHost: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField label="Porta IMAP" type="number" value={accountForm.imapPort} onChange={(event) => setAccountForm({ ...accountForm, imapPort: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12}>
            <FormControlLabel
              control={<Checkbox checked={!!accountForm.imapSecure} onChange={(event) => setAccountForm({ ...accountForm, imapSecure: event.target.checked })} />}
              label="IMAP com SSL/TLS"
            />
          </Grid>
          <Grid item xs={12} md={8}>
            <TextField label="Servidor SMTP" value={accountForm.smtpHost} onChange={(event) => setAccountForm({ ...accountForm, smtpHost: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12} md={4}>
            <TextField label="Porta SMTP" type="number" value={accountForm.smtpPort} onChange={(event) => setAccountForm({ ...accountForm, smtpPort: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12}>
            <FormControlLabel
              control={<Checkbox checked={!!accountForm.smtpSecure} onChange={(event) => setAccountForm({ ...accountForm, smtpSecure: event.target.checked })} />}
              label="SMTP com SSL/TLS"
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField label="Nome do remetente" value={accountForm.fromName} onChange={(event) => setAccountForm({ ...accountForm, fromName: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12} md={6}>
            <TextField label="Intervalo de sync em minutos" type="number" value={accountForm.syncIntervalMinutes} onChange={(event) => setAccountForm({ ...accountForm, syncIntervalMinutes: event.target.value })} fullWidth variant="outlined" margin="dense" />
          </Grid>
          <Grid item xs={12}>
            <FormControlLabel
              control={<Checkbox checked={!!accountForm.syncEnabled} onChange={(event) => setAccountForm({ ...accountForm, syncEnabled: event.target.checked })} />}
              label="Sincronizar caixa de entrada"
            />
          </Grid>
          <Grid item xs={12} md={6}>
            <FormControl variant="outlined" fullWidth margin="dense">
              <InputLabel id="email-account-users-label">Usuarios liberados</InputLabel>
              <Select
                labelId="email-account-users-label"
                multiple
                value={accountForm.userIds || []}
                onChange={(event) => setAccountForm({ ...accountForm, userIds: event.target.value })}
                label="Usuarios liberados"
                renderValue={selectedUserNames}
              >
                {availableUsers.map((item) => (
                  <MenuItem key={item.id} value={String(item.id)}>
                    <Checkbox checked={(accountForm.userIds || []).includes(String(item.id))} />
                    {item.name} - {item.email}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12} md={6}>
            <FormControl variant="outlined" fullWidth margin="dense">
              <InputLabel id="email-account-queues-label">Filas liberadas</InputLabel>
              <Select
                labelId="email-account-queues-label"
                multiple
                value={accountForm.queueIds || []}
                onChange={(event) => setAccountForm({ ...accountForm, queueIds: event.target.value })}
                label="Filas liberadas"
                renderValue={selectedQueueNames}
              >
                {availableQueues.map((item) => (
                  <MenuItem key={item.id} value={String(item.id)}>
                    <Checkbox checked={(accountForm.queueIds || []).includes(String(item.id))} />
                    {item.name}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>
          <Grid item xs={12}>
            <TextField
              label="Assinatura"
              value={accountForm.signature}
              onChange={(event) => setAccountForm({ ...accountForm, signature: event.target.value })}
              fullWidth
              multiline
              minRows={3}
              variant="outlined"
              margin="dense"
            />
          </Grid>
        </Grid>

        {!!accounts.length && (
          <Box mt={3}>
            <Typography variant="subtitle2">Contas cadastradas</Typography>
            {accounts.map((account) => (
              <Box key={account.id} display="flex" alignItems="center" justifyContent="space-between" py={1}>
                <Box display="flex" alignItems="center">
                  <Badge color={account.status === "CONNECTED" ? "primary" : "secondary"} variant="dot">
                    <Avatar><EmailIcon /></Avatar>
                  </Badge>
                  <Box ml={1.5}>
                    <Typography variant="body2">{account.name} - {account.email}</Typography>
                    <Typography variant="caption" color="textSecondary">{account.status}</Typography>
                    <Typography variant="caption" color="textSecondary" display="block">
                      Usuarios: {(account.users || []).map((item) => item.name).join(", ") || "nenhum direto"} | Filas: {(account.queues || []).map((item) => item.name).join(", ") || "nenhuma"}
                    </Typography>
                  </Box>
                </Box>
                <Box display="flex" alignItems="center">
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

        {loading && (
          <Box mt={2}>
            <Typography variant="caption" color="textSecondary">Carregando contas de email...</Typography>
          </Box>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setAccountForm({ ...emptyAccount })} disabled={saving}>
          Limpar
        </Button>
        <Button onClick={handleClose} disabled={saving}>
          Cancelar
        </Button>
        <Button color="primary" variant="contained" onClick={saveAccount} disabled={saving}>
          {saving ? "Salvando..." : "Salvar conexao"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EmailAccountSettingsModal;
