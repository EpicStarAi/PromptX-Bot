#!/usr/bin/env bash
set -Eeuo pipefail
cd "$(dirname "$0")"
pin=9ace3b93e95b42bbe9fdd8875a4b4593cbc841a5
if [[ ! -f .env ]]; then
  cp .env.example .env
  chmod 600 .env
  token=$(openssl rand -hex 32)
  sed -i "s/^AUTOCLIP_API_TOKEN=$/AUTOCLIP_API_TOKEN=$token/" .env
  echo "Edit .env with your private Tailnet IP and Ollama endpoint, then rerun."
  exit 1
fi
if ! grep -Eq '^AUTOCLIP_API_TOKEN=[A-Za-z0-9_-]{32,}$' .env ||
   grep -Eq 'YOUR_|^AUTOCLIP_BIND_IP=100\.64\.0\.1$' .env; then
  echo "Configure the private bind IP, model endpoint and strong API token in .env." >&2
  exit 1
fi
bind_ip=$(sed -n 's/^AUTOCLIP_BIND_IP=//p' .env | head -1)
if ! command -v tailscale >/dev/null || ! tailscale ip -4 | grep -Fxq "$bind_ip"; then
  echo "AUTOCLIP_BIND_IP must be an assigned local Tailscale IPv4 address." >&2
  exit 1
fi
if [[ ! -d upstream/.git ]]; then
  git clone --filter=blob:none --no-checkout https://github.com/zhouxiaoka/autoclip.git upstream
  git -C upstream checkout --detach "$pin"
fi
[[ "$(git -C upstream rev-parse HEAD)" == "$pin" ]] || {
  echo "Unexpected upstream version; review before replacing." >&2; exit 1;
}
mkdir -p data logs uploads
docker compose -p promptx-autoclip config --quiet
docker compose -p promptx-autoclip build
docker compose -p promptx-autoclip run --rm --no-deps --user root --entrypoint sh autoclip -c \
  'chown -R autoclip:autoclip /app/data /app/logs /app/uploads'
docker compose -p promptx-autoclip up -d
docker compose -p promptx-autoclip ps
