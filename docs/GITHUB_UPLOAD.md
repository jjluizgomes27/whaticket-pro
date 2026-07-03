# Subir o projeto para o GitHub

Use estes comandos dentro da pasta do projeto:

```bash
cd /home/deploy/whaticket-pro-novo-8091-3251/whaticket-pro-localhost2
git init
git add .
git status --short
```

Antes de commitar, confira se nao apareceu nenhum destes itens no `git status`:

- `backend/.env`
- `frontend/.env`
- `node_modules`
- `.postgres`
- `backend/private`
- `backend/public/company*`
- arquivos `.zip`, `.sql`, `.dump`, `.log`

Comando de checagem extra:

```bash
git diff --cached --name-only | grep -E '(^|/)(\.env$|node_modules/|\.postgres/|backend/private/|backend/public/company|.*\.(zip|sql|dump|log)$)' \
  && echo "ATENCAO: existe arquivo sensivel no commit" \
  || echo "OK: nenhum arquivo sensivel encontrado no commit"
```

Se a checagem estiver OK:

```bash
git commit -m "Versao inicial Whaticket Pro"
git branch -M main
git remote add origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git push -u origin main
```

Se o remote ja existir e precisar trocar a URL:

```bash
git remote set-url origin https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
git push -u origin main
```

## Depois de clonar na VPS

```bash
git clone https://github.com/SEU_USUARIO/SEU_REPOSITORIO.git
cd SEU_REPOSITORIO
sudo bash deploy/install-vps-ssl.sh \
  --app-domain app.seudominio.com \
  --api-domain api.seudominio.com \
  --email admin@seudominio.com
```

Antes de rodar o instalador, os DNS `app.seudominio.com` e `api.seudominio.com` precisam apontar para o IP da VPS.
