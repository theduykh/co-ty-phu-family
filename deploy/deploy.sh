#!/bin/sh
set -eu
cd "$(dirname "$0")"
umask 077
mkdir -p data backups
chown 1000:1000 data
mkdir -p app/dist/portraits app/dist/previews
chmod 755 app app/dist app/dist/assets app/dist/portraits app/dist/previews
find app/dist/portraits app/dist/previews -type f -name "*.jpg" -exec chmod 644 {} +
chmod 644 app/*.js app/package.json app/outline.json app/dist/index.html app/dist/assets/*
if ! grep -q '/nam-luyen-family-game/assets/' app/dist/index.html; then
  echo "ERROR: app/dist/index.html does not use base /nam-luyen-family-game/. Rebuild with: npm run build:vps" >&2
  exit 1
fi
if [ ! -e .env ]; then
  python3 - <<'PY'
import secrets
with open('.env', 'x') as f:
    print('PINS=' + ','.join(map(str, secrets.SystemRandom().sample(range(100000,1000000),13))), file=f)
PY
fi
if ! grep -q '^ADMIN_KEY=' .env; then
  python3 -c 'import secrets; print("ADMIN_KEY="+secrets.token_urlsafe(24))' >> .env
fi
docker-compose config -q
docker-compose build game
docker-compose rm -sf game || true
docker-compose up -d game
