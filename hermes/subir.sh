#!/bin/sh
set -eu
: "${NOBUGGY_VPS:?defina NOBUGGY_VPS, por exemplo root@ip-da-vps}"
DIR=/opt/nobuggy-hermes
cd "$(dirname "$0")"
ssh "$NOBUGGY_VPS" "mkdir -p $DIR/data $DIR/segredos && chmod 700 $DIR/segredos && test -f $DIR/segredos/hermes.env || (umask 077 && printf 'API_SERVER_ENABLED=true\nAPI_SERVER_HOST=0.0.0.0\nAPI_SERVER_MODEL_NAME=nobuggy\nAPI_SERVER_KEY=%s\nOPENROUTER_API_KEY=\n' \"\$(openssl rand -hex 32)\" > $DIR/segredos/hermes.env)"
ssh "$NOBUGGY_VPS" "grep -q '^HERMES_DASHBOARD_BASIC_AUTH_PASSWORD=' $DIR/segredos/hermes.env || (umask 077 && S=\$(openssl rand -base64 24 | tr -d '/+=') && printf 'HERMES_DASHBOARD=true\nHERMES_DASHBOARD_HOST=0.0.0.0\nHERMES_DASHBOARD_BASIC_AUTH_USERNAME=nobuggy\nHERMES_DASHBOARD_BASIC_AUTH_PASSWORD=%s\nHERMES_DASHBOARD_BASIC_AUTH_SECRET=%s\n' \"\$S\" \"\$(openssl rand -base64 32)\" >> $DIR/segredos/hermes.env && printf 'nobuggy:%s\n' \"\$(printf %s \"\$S\" | openssl passwd -apr1 -stdin)\" > $DIR/segredos/painel.htpasswd)"
scp -q docker-compose.yml "$NOBUGGY_VPS:$DIR/"
scp -q config.yaml SOUL.md "$NOBUGGY_VPS:$DIR/data/"
scp -q traefik.yaml "$NOBUGGY_VPS:$DIR/traefik.modelo.yaml"
ssh "$NOBUGGY_VPS" "python3 -c 'import sys; m=open(sys.argv[1]).read(); u=open(sys.argv[2]).read().strip(); open(sys.argv[3],\"w\").write(m.replace(\"__USUARIO_PAINEL__\", u))' $DIR/traefik.modelo.yaml $DIR/segredos/painel.htpasswd /etc/easypanel/traefik/config/nobuggy-hermes.yaml && chmod 600 /etc/easypanel/traefik/config/nobuggy-hermes.yaml"
ssh "$NOBUGGY_VPS" "cd $DIR && docker compose up -d --force-recreate"
