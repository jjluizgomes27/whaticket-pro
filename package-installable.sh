#!/usr/bin/env bash
set -Eeuo pipefail

SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
OUTDIR="${OUTDIR:-/home/deploy/whaticket-pro-packages}"
STAGE="${STAGE:-/tmp/whaticket-pro-localhost2-package}"
STAMP="${STAMP:-$(date +%Y%m%d-%H%M)}"
PKG="${PKG:-whaticket-pro-localhost2-instalavel-${STAMP}.zip}"
PACKAGE_DIR="$STAGE/whaticket-pro-localhost2"
ZIP_PATH="$OUTDIR/$PKG"

rm -rf "$STAGE"
mkdir -p "$PACKAGE_DIR" "$OUTDIR"

rsync -a "$SRC/" "$PACKAGE_DIR/" \
  --exclude "backend/node_modules/" \
  --exclude "frontend/node_modules/" \
  --exclude ".postgres/" \
  --exclude ".git/" \
  --exclude ".env" \
  --exclude "*.log" \
  --exclude "*.tmp" \
  --exclude "backend/private/sessions/" \
  --exclude "backend/public/company*/sessions/" \
  --exclude "backend/public/company*/whatsapp*/" \
  --exclude "backend/public/company*/baileys*" \
  --exclude "backend/public/company*/qrcode*"

chmod +x "$PACKAGE_DIR/install.sh" \
  "$PACKAGE_DIR/start-local-postgres.sh" \
  "$PACKAGE_DIR/package-installable.sh" \
  "$PACKAGE_DIR/deploy/install-vps-ssl.sh"

cd "$STAGE"
find whaticket-pro-localhost2 -type f | sort > "$PACKAGE_DIR/MANIFEST.txt"
zip -qr "$ZIP_PATH" whaticket-pro-localhost2

if unzip -Z1 "$ZIP_PATH" | grep -E '(^|/)(node_modules|\.postgres)(/|$)|(^|/)\.env$|\.log$' >/dev/null; then
  echo "Package validation failed: forbidden runtime files were included." >&2
  unzip -Z1 "$ZIP_PATH" | grep -E '(^|/)(node_modules|\.postgres)(/|$)|(^|/)\.env$|\.log$' >&2
  exit 1
fi

echo "$ZIP_PATH"
ls -lh "$ZIP_PATH"
