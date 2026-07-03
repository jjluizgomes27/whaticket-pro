#!/usr/bin/env bash
set -Eeuo pipefail
IFS=$'\n\t'

APP_NAME="whaticket-pro"
APP_USER="${APP_USER:-deploy}"
PROJECT_DIR="${PROJECT_DIR:-/opt/whaticket-pro}"
APP_DOMAIN="${APP_DOMAIN:-}"
API_DOMAIN="${API_DOMAIN:-}"
SSL_EMAIL="${SSL_EMAIL:-}"
ENABLE_SSL="${ENABLE_SSL:-true}"
FORCE_ENV="${FORCE_ENV:-false}"
BUILD_APP="${BUILD_APP:-true}"
BACKEND_PORT="${BACKEND_PORT:-8091}"
FRONTEND_PORT="${FRONTEND_PORT:-3251}"
DB_NAME="${DB_NAME:-whaticket}"
DB_USER="${DB_USER:-whaticket}"
DB_PASS="${DB_PASS:-}"
REDIS_DB="${REDIS_DB:-2}"
NGINX_SITE="${NGINX_SITE:-whaticket-pro}"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SOURCE_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

log() {
  printf '\n[%s] %s\n' "$(date +%H:%M:%S)" "$*"
}

warn() {
  printf '\n[WARN] %s\n' "$*" >&2
}

die() {
  printf '\n[ERRO] %s\n' "$*" >&2
  exit 1
}

usage() {
  cat <<USAGE
Instalador VPS com SSL para Whaticket Pro.

Uso:
  sudo bash deploy/install-vps-ssl.sh \\
    --app-domain app.seudominio.com \\
    --api-domain api.seudominio.com \\
    --email admin@seudominio.com

Opcoes:
  --app-domain DOMINIO      Dominio do painel/frontend.
  --api-domain DOMINIO      Dominio da API/backend.
  --email EMAIL             Email para o certificado Let's Encrypt.
  --project-dir CAMINHO     Pasta final do projeto. Padrao: /opt/whaticket-pro
  --app-user USUARIO        Usuario Linux que executara o PM2. Padrao: deploy
  --backend-port PORTA      Porta interna do backend. Padrao: 8091
  --frontend-port PORTA     Porta interna do frontend. Padrao: 3251
  --db-name NOME            Banco PostgreSQL. Padrao: whaticket
  --db-user USUARIO         Usuario PostgreSQL. Padrao: whaticket
  --db-pass SENHA           Senha PostgreSQL. Padrao: gerada automaticamente
  --redis-db NUMERO         Indice Redis usado pelo app. Padrao: 2
  --no-ssl                  Configura Nginx sem emitir certificado.
  --skip-build              Usa dist/build existentes, sem recompilar.
  --force-env               Faz backup dos .env atuais antes de atualizar.
  --help                    Mostra esta ajuda.

Tambem e possivel usar variaveis de ambiente com os mesmos nomes:
APP_DOMAIN, API_DOMAIN, SSL_EMAIL, PROJECT_DIR, APP_USER, DB_PASS etc.
USAGE
}

parse_args() {
  while [[ $# -gt 0 ]]; do
    case "$1" in
      --app-domain)
        APP_DOMAIN="${2:-}"
        shift 2
        ;;
      --api-domain)
        API_DOMAIN="${2:-}"
        shift 2
        ;;
      --email)
        SSL_EMAIL="${2:-}"
        shift 2
        ;;
      --project-dir)
        PROJECT_DIR="${2:-}"
        shift 2
        ;;
      --app-user)
        APP_USER="${2:-}"
        shift 2
        ;;
      --backend-port)
        BACKEND_PORT="${2:-}"
        shift 2
        ;;
      --frontend-port)
        FRONTEND_PORT="${2:-}"
        shift 2
        ;;
      --db-name)
        DB_NAME="${2:-}"
        shift 2
        ;;
      --db-user)
        DB_USER="${2:-}"
        shift 2
        ;;
      --db-pass)
        DB_PASS="${2:-}"
        shift 2
        ;;
      --redis-db)
        REDIS_DB="${2:-}"
        shift 2
        ;;
      --no-ssl)
        ENABLE_SSL=false
        shift
        ;;
      --skip-build)
        BUILD_APP=false
        shift
        ;;
      --force-env)
        FORCE_ENV=true
        shift
        ;;
      --help|-h)
        usage
        exit 0
        ;;
      *)
        die "Opcao desconhecida: $1"
        ;;
    esac
  done
}

require_root() {
  if [[ "$(id -u)" -ne 0 ]]; then
    die "Execute como root: sudo bash deploy/install-vps-ssl.sh ..."
  fi
}

validate_identifier() {
  local value="$1"
  local label="$2"

  if [[ ! "$value" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
    die "$label invalido: use apenas letras, numeros e underscore, iniciando por letra ou underscore."
  fi
}

validate_config() {
  [[ -n "$APP_DOMAIN" ]] || die "Informe --app-domain."
  [[ -n "$API_DOMAIN" ]] || die "Informe --api-domain."

  if [[ "$ENABLE_SSL" == "true" && -z "$SSL_EMAIL" ]]; then
    die "Informe --email para emitir SSL com Let's Encrypt."
  fi

  if [[ "$APP_DOMAIN" == "$API_DOMAIN" ]]; then
    die "Use dominios diferentes para app e API, por exemplo app.seudominio.com e api.seudominio.com."
  fi

  if [[ "$PROJECT_DIR" =~ [[:space:]] ]]; then
    die "PROJECT_DIR nao pode conter espacos."
  fi

  validate_identifier "$DB_NAME" "DB_NAME"
  validate_identifier "$DB_USER" "DB_USER"

  [[ "$BACKEND_PORT" =~ ^[0-9]+$ ]] || die "BACKEND_PORT invalido."
  [[ "$FRONTEND_PORT" =~ ^[0-9]+$ ]] || die "FRONTEND_PORT invalido."
  [[ "$REDIS_DB" =~ ^[0-9]+$ ]] || die "REDIS_DB invalido."
}

random_hex() {
  openssl rand -hex "${1:-24}"
}

install_base_packages() {
  log "Instalando pacotes do sistema"
  export DEBIAN_FRONTEND=noninteractive

  apt-get update
  apt-get install -y \
    ca-certificates \
    curl \
    gnupg \
    lsb-release \
    apt-transport-https \
    software-properties-common \
    git \
    unzip \
    rsync \
    build-essential \
    python3 \
    make \
    g++ \
    pkg-config \
    openssl \
    nginx \
    certbot \
    python3-certbot-nginx \
    postgresql \
    postgresql-contrib \
    redis-server \
    ffmpeg \
    imagemagick \
    webp \
    ufw

  apt-get install -y \
    fonts-liberation \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libcups2 \
    libdbus-1-3 \
    libdrm2 \
    libgbm1 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libx11-xcb1 \
    libxcomposite1 \
    libxdamage1 \
    libxrandr2 \
    xdg-utils || warn "Algumas dependencias graficas opcionais do Chromium/Puppeteer nao foram instaladas."

  if ! dpkg -s libasound2t64 >/dev/null 2>&1 && ! dpkg -s libasound2 >/dev/null 2>&1; then
    apt-get install -y libasound2t64 || apt-get install -y libasound2 || warn "libasound nao foi instalada."
  fi
}

ensure_node_and_pm2() {
  local node_major=0

  if command -v node >/dev/null 2>&1; then
    node_major="$(node -p "Number(process.versions.node.split('.')[0])" 2>/dev/null || echo 0)"
  fi

  if [[ "$node_major" -lt 20 ]]; then
    log "Instalando Node.js 20"
    curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
    apt-get install -y nodejs
  else
    log "Node.js ja instalado: $(node -v)"
  fi

  log "Instalando/atualizando PM2"
  npm install -g pm2
}

enable_services() {
  log "Habilitando PostgreSQL, Redis e Nginx"
  systemctl enable --now postgresql
  systemctl enable --now redis-server
  systemctl enable --now nginx
}

create_app_user() {
  if ! id "$APP_USER" >/dev/null 2>&1; then
    log "Criando usuario Linux $APP_USER"
    adduser --disabled-password --gecos "" "$APP_USER"
  fi
}

copy_project() {
  local source_real
  local target_real

  log "Preparando projeto em $PROJECT_DIR"
  mkdir -p "$PROJECT_DIR"

  source_real="$(realpath "$SOURCE_DIR")"
  target_real="$(realpath "$PROJECT_DIR")"

  if [[ "$source_real" != "$target_real" ]]; then
    rsync -a "$SOURCE_DIR/" "$PROJECT_DIR/" \
      --exclude "backend/node_modules/" \
      --exclude "frontend/node_modules/" \
      --exclude ".postgres/" \
      --exclude ".git/" \
      --exclude "backend/.env" \
      --exclude "frontend/.env" \
      --exclude "*.log" \
      --exclude "*.tmp" \
      --exclude "backend/private/sessions/" \
      --exclude "backend/public/company*/sessions/" \
      --exclude "backend/public/company*/whatsapp*/" \
      --exclude "backend/public/company*/baileys*" \
      --exclude "backend/public/company*/qrcode*"
  fi

  mkdir -p "$PROJECT_DIR/backend/private/sessions" "$PROJECT_DIR/backend/logs" "$PROJECT_DIR/backend/public"
  chmod +x "$PROJECT_DIR/install.sh" "$PROJECT_DIR/start-local-postgres.sh" "$PROJECT_DIR/package-installable.sh" 2>/dev/null || true
  chmod +x "$PROJECT_DIR/deploy/install-vps-ssl.sh" 2>/dev/null || true
  chown -R "$APP_USER:$APP_USER" "$PROJECT_DIR"
}

env_value() {
  local file="$1"
  local key="$2"

  if [[ ! -f "$file" ]]; then
    return 0
  fi

  grep -E "^${key}=" "$file" | tail -n 1 | cut -d= -f2- | sed -e "s/^['\"]//" -e "s/['\"]$//"
}

upsert_env_var() {
  local file="$1"
  local key="$2"
  local value="$3"
  local escaped

  touch "$file"
  escaped="$(printf '%s' "$value" | sed -e 's/[\/&]/\\&/g')"

  if grep -qE "^${key}=" "$file"; then
    sed -i "s/^${key}=.*/${key}=${escaped}/" "$file"
  else
    printf '%s=%s\n' "$key" "$value" >> "$file"
  fi
}

prepare_env_files() {
  local backend_env="$PROJECT_DIR/backend/.env"
  local frontend_env="$PROJECT_DIR/frontend/.env"
  local backend_url="https://${API_DOMAIN}"
  local frontend_url="https://${APP_DOMAIN}"
  local existing_db_pass
  local existing_jwt
  local jwt_secret

  if [[ "$ENABLE_SSL" != "true" ]]; then
    backend_url="http://${API_DOMAIN}"
    frontend_url="http://${APP_DOMAIN}"
  fi

  log "Configurando arquivos .env"

  if [[ ! -f "$backend_env" ]]; then
    cp "$PROJECT_DIR/backend/.env.example" "$backend_env"
  elif [[ "$FORCE_ENV" == "true" ]]; then
    cp "$backend_env" "${backend_env}.bak.$(date +%Y%m%d%H%M%S)"
  fi

  if [[ ! -f "$frontend_env" ]]; then
    cp "$PROJECT_DIR/frontend/.env.example" "$frontend_env"
  elif [[ "$FORCE_ENV" == "true" ]]; then
    cp "$frontend_env" "${frontend_env}.bak.$(date +%Y%m%d%H%M%S)"
  fi

  existing_db_pass="$(env_value "$backend_env" DB_PASS || true)"
  if [[ -z "$DB_PASS" ]]; then
    if [[ -n "$existing_db_pass" && "$existing_db_pass" != "whaticket" ]]; then
      DB_PASS="$existing_db_pass"
    else
      DB_PASS="$(random_hex 18)"
    fi
  fi

  existing_jwt="$(env_value "$backend_env" JWT_SECRET || true)"
  if [[ -n "$existing_jwt" && "$existing_jwt" != "change-me-before-production" ]]; then
    jwt_secret="$existing_jwt"
  else
    jwt_secret="$(random_hex 32)"
  fi

  upsert_env_var "$backend_env" NODE_ENV "production"
  upsert_env_var "$backend_env" BACKEND_URL "$backend_url"
  upsert_env_var "$backend_env" FRONTEND_URL "$frontend_url"
  upsert_env_var "$backend_env" PORT "$BACKEND_PORT"
  upsert_env_var "$backend_env" DB_DIALECT "postgres"
  upsert_env_var "$backend_env" DB_HOST "127.0.0.1"
  upsert_env_var "$backend_env" DB_PORT "5432"
  upsert_env_var "$backend_env" DB_NAME "$DB_NAME"
  upsert_env_var "$backend_env" DB_USER "$DB_USER"
  upsert_env_var "$backend_env" DB_PASS "$DB_PASS"
  upsert_env_var "$backend_env" DB_SSL "false"
  upsert_env_var "$backend_env" REDIS_URI "redis://127.0.0.1:6379/${REDIS_DB}"
  upsert_env_var "$backend_env" REDIS_URI_MSG_CONN "redis://127.0.0.1:6379/${REDIS_DB}"
  upsert_env_var "$backend_env" REDIS_URI_ACK "redis://127.0.0.1:6379/${REDIS_DB}"
  upsert_env_var "$backend_env" JWT_SECRET "$jwt_secret"
  upsert_env_var "$backend_env" SESSIONS_DRIVER "fs"
  upsert_env_var "$backend_env" SESSIONS_DIR "private/sessions"
  upsert_env_var "$backend_env" SOCKET_DEBUG "false"

  upsert_env_var "$frontend_env" REACT_APP_BACKEND_URL "$backend_url"
  upsert_env_var "$frontend_env" PORT "$FRONTEND_PORT"
  upsert_env_var "$frontend_env" SERVER_PORT "$FRONTEND_PORT"
  upsert_env_var "$frontend_env" HOST "0.0.0.0"

  chown "$APP_USER:$APP_USER" "$backend_env" "$frontend_env"
  chmod 600 "$backend_env"
  chmod 644 "$frontend_env"
}

sql_escape() {
  printf "%s" "$1" | sed "s/'/''/g"
}

setup_database() {
  local escaped_pass

  log "Criando usuario e banco PostgreSQL"
  escaped_pass="$(sql_escape "$DB_PASS")"

  runuser -u postgres -- psql -v ON_ERROR_STOP=1 <<SQL
DO \$\$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '${DB_USER}') THEN
    CREATE ROLE "${DB_USER}" LOGIN PASSWORD '${escaped_pass}';
  ELSE
    ALTER ROLE "${DB_USER}" WITH LOGIN PASSWORD '${escaped_pass}';
  END IF;
END
\$\$;
SELECT 'CREATE DATABASE "${DB_NAME}" OWNER "${DB_USER}"'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '${DB_NAME}')\gexec
SQL
}

run_as_app() {
  runuser -u "$APP_USER" -- bash -lc "$1"
}

install_app_dependencies() {
  log "Instalando dependencias Node do backend"
  run_as_app "cd '$PROJECT_DIR/backend' && npm ci"

  log "Instalando dependencias Node do frontend"
  run_as_app "cd '$PROJECT_DIR/frontend' && npm ci"
}

build_app() {
  if [[ "$BUILD_APP" != "true" ]]; then
    log "Build ignorado por --skip-build"
    return
  fi

  log "Compilando backend"
  run_as_app "cd '$PROJECT_DIR/backend' && npm run build"

  log "Compilando frontend"
  run_as_app "cd '$PROJECT_DIR/frontend' && CI=false NODE_OPTIONS=--max-old-space-size=6144 npx craco build"
}

run_migrations() {
  log "Executando migrations"
  run_as_app "cd '$PROJECT_DIR/backend' && npx sequelize db:migrate"
}

start_pm2() {
  local backend_name="whaticket-pro-backend-${BACKEND_PORT}"
  local frontend_name="whaticket-pro-frontend-${FRONTEND_PORT}"
  local app_home

  log "Iniciando aplicacao com PM2"
  app_home="$(getent passwd "$APP_USER" | cut -d: -f6)"

  run_as_app "pm2 delete '$backend_name' >/dev/null 2>&1 || true"
  run_as_app "pm2 delete '$frontend_name' >/dev/null 2>&1 || true"
  run_as_app "cd '$PROJECT_DIR' && pm2 start ecosystem.vps.config.js --update-env && pm2 save"

  env PATH="$PATH" pm2 startup systemd -u "$APP_USER" --hp "$app_home" >/dev/null || warn "Nao foi possivel configurar PM2 no boot automaticamente."
  systemctl enable "pm2-${APP_USER}" >/dev/null 2>&1 || true
}

configure_nginx() {
  local site_file="/etc/nginx/sites-available/${NGINX_SITE}.conf"

  log "Configurando Nginx"
  cat > "$site_file" <<NGINX
map \$http_upgrade \$connection_upgrade {
    default upgrade;
    '' close;
}

server {
    listen 80;
    listen [::]:80;
    server_name ${APP_DOMAIN};

    client_max_body_size 100M;

    location / {
        proxy_pass http://127.0.0.1:${FRONTEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection \$connection_upgrade;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}

server {
    listen 80;
    listen [::]:80;
    server_name ${API_DOMAIN};

    client_max_body_size 100M;

    location / {
        proxy_pass http://127.0.0.1:${BACKEND_PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection \$connection_upgrade;
        proxy_cache_bypass \$http_upgrade;
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
NGINX

  ln -sfn "$site_file" "/etc/nginx/sites-enabled/${NGINX_SITE}.conf"
  rm -f /etc/nginx/sites-enabled/default
  nginx -t
  systemctl reload nginx
}

configure_firewall() {
  if ! command -v ufw >/dev/null 2>&1; then
    return
  fi

  log "Liberando portas no UFW"
  ufw allow OpenSSH >/dev/null || true
  ufw allow 'Nginx Full' >/dev/null || true

  if ufw status | grep -qi inactive; then
    warn "UFW esta instalado, mas inativo. Ative manualmente com: sudo ufw enable"
  fi
}

check_dns_hint() {
  local public_ip
  local app_ip
  local api_ip

  public_ip="$(curl -4 -fsS https://api.ipify.org 2>/dev/null || true)"
  app_ip="$(getent ahostsv4 "$APP_DOMAIN" | awk 'NR==1 {print $1}' || true)"
  api_ip="$(getent ahostsv4 "$API_DOMAIN" | awk 'NR==1 {print $1}' || true)"

  [[ -n "$public_ip" ]] || return

  if [[ -n "$app_ip" && "$app_ip" != "$public_ip" ]]; then
    warn "$APP_DOMAIN aponta para $app_ip, mas o IP publico da VPS parece ser $public_ip."
  fi

  if [[ -n "$api_ip" && "$api_ip" != "$public_ip" ]]; then
    warn "$API_DOMAIN aponta para $api_ip, mas o IP publico da VPS parece ser $public_ip."
  fi
}

issue_ssl() {
  if [[ "$ENABLE_SSL" != "true" ]]; then
    warn "SSL desativado por --no-ssl."
    return
  fi

  log "Emitindo SSL Let's Encrypt"
  check_dns_hint
  certbot --nginx \
    --non-interactive \
    --agree-tos \
    --redirect \
    --email "$SSL_EMAIL" \
    -d "$APP_DOMAIN" \
    -d "$API_DOMAIN"

  systemctl reload nginx
}

smoke_checks() {
  log "Verificando servicos locais"
  curl -fsS "http://127.0.0.1:${BACKEND_PORT}/health" >/dev/null || warn "Backend nao respondeu em /health."
  curl -fsS "http://127.0.0.1:${FRONTEND_PORT}/" >/dev/null || warn "Frontend nao respondeu localmente."
}

print_summary() {
  local scheme="https"

  if [[ "$ENABLE_SSL" != "true" ]]; then
    scheme="http"
  fi

  cat <<SUMMARY

Instalacao concluida.

Frontend: ${scheme}://${APP_DOMAIN}
Backend:  ${scheme}://${API_DOMAIN}
Projeto:  ${PROJECT_DIR}
Usuario:  ${APP_USER}
Banco:    ${DB_NAME} (${DB_USER})

Comandos uteis:
  pm2 list
  pm2 logs whaticket-pro-backend-${BACKEND_PORT}
  pm2 logs whaticket-pro-frontend-${FRONTEND_PORT}
  systemctl status nginx postgresql redis-server
  certbot certificates

Antes de rodar em uma VPS real, confirme que os DNS A de ${APP_DOMAIN} e ${API_DOMAIN} apontam para o IP da VPS.
SUMMARY
}

main() {
  parse_args "$@"
  require_root
  validate_config
  install_base_packages
  ensure_node_and_pm2
  enable_services
  create_app_user
  copy_project
  prepare_env_files
  setup_database
  install_app_dependencies
  build_app
  run_migrations
  start_pm2
  configure_nginx
  configure_firewall
  issue_ssl
  smoke_checks
  print_summary
}

main "$@"
