#!/usr/bin/env bash
# Run on the box from ~/quark/deploy (or wherever you copied it). Renders livekit.yaml from .env, then starts everything.
set -euo pipefail
cd "$(dirname "$0")"
set -a; source .env; set +a
sed -e "s|__LIVEKIT_API_KEY__|${LIVEKIT_API_KEY}|" -e "s|__LIVEKIT_API_SECRET__|${LIVEKIT_API_SECRET}|" \
    -e "s|__TURN_HOST__|${TURN_HOST}|" -e "s|__TURN_PASSWORD__|${TURN_PASSWORD}|" livekit.yaml.template > livekit.yaml
sed -e "s|__TURN_HOST__|${TURN_HOST}|g" -e "s|__TURN_PASSWORD__|${TURN_PASSWORD}|" -e "s|__PRIVATE_IP__|${PRIVATE_IP}|" \
    turnserver.conf.template > turnserver.conf
docker compose up -d --build "$@"
docker compose ps
