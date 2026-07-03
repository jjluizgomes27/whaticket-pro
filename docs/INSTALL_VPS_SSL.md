# Instalacao em VPS com SSL

Este instalador prepara uma VPS Ubuntu para rodar o Whaticket Pro em producao com:

- Node.js 20
- PM2
- PostgreSQL
- Redis
- Nginx
- Certbot / Let's Encrypt
- FFmpeg e dependencias comuns de midia/Puppeteer
- Build do backend e frontend
- Migrations do banco
- Inicializacao automatica via PM2/systemd

## Requisitos antes de rodar

1. Use uma VPS Ubuntu limpa ou sem outros sites usando os mesmos dominios.
2. Crie dois registros DNS tipo `A` apontando para o IP da VPS:
   - `app.seudominio.com` para o painel
   - `api.seudominio.com` para o backend
3. Aguarde a propagacao do DNS antes de emitir SSL.

O instalador usa dois subdominios porque o frontend React precisa gravar a URL da API durante o build.

## Como executar

Entre na pasta do projeto na VPS e rode:

```bash
sudo bash deploy/install-vps-ssl.sh \
  --app-domain app.seudominio.com \
  --api-domain api.seudominio.com \
  --email admin@seudominio.com
```

Por padrao o projeto sera instalado em `/opt/whaticket-pro` e executado pelo usuario Linux `deploy`.

## Opcoes uteis

```bash
sudo bash deploy/install-vps-ssl.sh \
  --app-domain app.seudominio.com \
  --api-domain api.seudominio.com \
  --email admin@seudominio.com \
  --project-dir /opt/whaticket-pro \
  --app-user deploy \
  --db-name whaticket \
  --db-user whaticket
```

Para informar uma senha propria do banco:

```bash
sudo bash deploy/install-vps-ssl.sh \
  --app-domain app.seudominio.com \
  --api-domain api.seudominio.com \
  --email admin@seudominio.com \
  --db-pass 'uma-senha-forte'
```

Para configurar sem SSL temporariamente:

```bash
sudo bash deploy/install-vps-ssl.sh \
  --app-domain app.seudominio.com \
  --api-domain api.seudominio.com \
  --no-ssl
```

## Depois da instalacao

Comandos de verificacao:

```bash
pm2 list
pm2 logs whaticket-pro-backend-8091
pm2 logs whaticket-pro-frontend-3251
systemctl status nginx postgresql redis-server
certbot certificates
```

Arquivos importantes:

- Backend: `/opt/whaticket-pro/backend/.env`
- Frontend: `/opt/whaticket-pro/frontend/.env`
- Nginx: `/etc/nginx/sites-available/whaticket-pro.conf`
- PM2: `/opt/whaticket-pro/ecosystem.vps.config.js`

## Renovacao SSL

O Certbot instala renovacao automatica por timer/systemd. Para testar:

```bash
sudo certbot renew --dry-run
```
