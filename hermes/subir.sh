#!/bin/sh
set -eu
: "${NOBUGGY_VPS:?defina NOBUGGY_VPS, por exemplo root@ip-da-vps}"
DIR=/opt/nobuggy-hermes
cd "$(dirname "$0")"
ssh "$NOBUGGY_VPS" "mkdir -p $DIR/data $DIR/segredos && chmod 700 $DIR/segredos && test -f $DIR/segredos/hermes.env || (umask 077 && printf 'API_SERVER_ENABLED=true\nAPI_SERVER_HOST=0.0.0.0\nAPI_SERVER_MODEL_NAME=nobuggy\nAPI_SERVER_KEY=%s\nOPENROUTER_API_KEY=\n' \"\$(openssl rand -hex 32)\" > $DIR/segredos/hermes.env)"
scp -q docker-compose.yml "$NOBUGGY_VPS:$DIR/"
scp -q config.yaml SOUL.md "$NOBUGGY_VPS:$DIR/data/"
scp -q traefik.yaml "$NOBUGGY_VPS:/etc/easypanel/traefik/config/nobuggy-hermes.yaml"
ssh "$NOBUGGY_VPS" "cd $DIR && docker compose up -d --force-recreate"
