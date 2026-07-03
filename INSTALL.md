# Whaticket Pro - pacote instalavel

Este zip contem o projeto pronto para instalar em Ubuntu/WSL/Linux usando PM2.

## Requisitos

- Node.js 20+
- npm
- PM2 (`npm install -g pm2`)
- PostgreSQL com `psql`, `pg_isready`, `pg_ctl` e `initdb`
- Redis rodando localmente

## Instalar

```bash
unzip whaticket-pro-localhost2-instalavel.zip
cd whaticket-pro-localhost2
chmod +x install.sh
./install.sh
```

## Instalar em VPS com SSL

Para uma VPS Ubuntu com Nginx, PostgreSQL, Redis, PM2 e SSL Let's Encrypt, use:

```bash
sudo bash deploy/install-vps-ssl.sh \
  --app-domain app.seudominio.com \
  --api-domain api.seudominio.com \
  --email admin@seudominio.com
```

Veja o guia completo em `docs/INSTALL_VPS_SSL.md`.

## Subir no GitHub

Veja os comandos em `docs/GITHUB_UPLOAD.md`.

Por padrao, o instalador usa:

- Frontend: `http://localhost:3251`
- Backend: `http://localhost:8091`
- PostgreSQL: `127.0.0.1:5440`
- Banco: `whaticket_segundo`
- Redis: `redis://127.0.0.1:6379/2`

Os arquivos `backend/.env` e `frontend/.env` sao criados a partir dos exemplos se ainda nao existirem. Ajuste esses arquivos antes de rodar `./install.sh` se quiser mudar portas, URLs, banco ou secrets.

## Recompilar

O pacote ja inclui `backend/dist` e `frontend/build`. Para reconstruir durante a instalacao:

```bash
BUILD=true ./install.sh
```

## Comandos uteis

```bash
pm2 list
pm2 logs whaticket-pro-backend-8091
pm2 logs whaticket-pro-frontend-3251
curl http://localhost:8091/health
```

## Observacoes

- `node_modules` nao esta incluido no zip.
- A pasta `.postgres` local e o banco atual nao estao incluidos no zip.
- Secrets reais de `.env` nao devem ser distribuidos; use os arquivos `.env.example` como base.
