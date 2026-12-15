#!/usr/bin/env bash
# Run as ubuntu on the VPS. Creates the read-only grafana roles and Grafana's provisioning in /data/naito-grafana
set -euo pipefail

ROOT=/data/naito-grafana
DEV_DB=6usip9qm3vi4dulvzpjkxxmh
PROD_DB=hcyoqo2ssnlpn6lziqwzu30x
DEV_APP=190vbhcb6qmyxrefbelm0twv
PROD_APP=x99qbsck9k5s1ndbxoql8ucf

if sudo test -e "$ROOT/provisioning/datasources/naito.yaml"; then
  echo "$ROOT already provisioned, stopping" >&2
  exit 1
fi

create_role() {
  local container=$1 password=$2
  local psql=(sudo docker exec -i "$container" psql -v ON_ERROR_STOP=1 -U postgres -d one.naito.wallet -Atq)
  if [ "$("${psql[@]}" -c "SELECT count(*) FROM pg_roles WHERE rolname = 'grafana'")" != 0 ]; then
    echo "grafana role already exists in $container" >&2
    exit 1
  fi
  "${psql[@]}" -v pw="$password" <<'SQL'
CREATE ROLE grafana LOGIN PASSWORD :'pw' CONNECTION LIMIT 5;
ALTER ROLE grafana SET default_transaction_read_only = on;
SQL
  echo "grafana role created in $container"
}

DEV_PW=$(openssl rand -hex 24)
PROD_PW=$(openssl rand -hex 24)
create_role "$DEV_DB" "$DEV_PW"
create_role "$PROD_DB" "$PROD_PW"

admin_token() {
  coolify app env list "$1" --format json -s | python3 -c 'import sys, json; print(next(e["value"] for e in json.load(sys.stdin) if e["key"] == "ADMIN_TOKEN"))'
}

DEV_TOKEN=$(admin_token "$DEV_APP")
PROD_TOKEN=$(admin_token "$PROD_APP")
test -n "$DEV_TOKEN" && test -n "$PROD_TOKEN"

sudo install -d -m 0750 -o root -g 472 "$ROOT" "$ROOT/provisioning" "$ROOT/provisioning/datasources" "$ROOT/provisioning/dashboards" "$ROOT/provisioning/alerting" "$ROOT/dashboards"

sudo install -m 0640 -o root -g 472 /dev/stdin "$ROOT/provisioning/datasources/naito.yaml" <<YAML
apiVersion: 1
prune: true
datasources:
  - name: Wallet dev
    uid: wallet-dev
    type: grafana-postgresql-datasource
    url: $DEV_DB:5432
    user: grafana
    editable: false
    jsonData:
      database: one.naito.wallet
      sslmode: disable
      postgresVersion: 1800
      maxOpenConns: 2
    secureJsonData:
      password: $DEV_PW
  - name: Wallet prod
    uid: wallet-prod
    type: grafana-postgresql-datasource
    url: $PROD_DB:5432
    user: grafana
    editable: false
    jsonData:
      database: one.naito.wallet
      sslmode: disable
      postgresVersion: 1800
      maxOpenConns: 2
    secureJsonData:
      password: $PROD_PW
  - name: Wallet dev activity
    uid: wallet-dev-activity
    type: yesoreyeram-infinity-datasource
    url: https://dev.wallet.naito.one
    editable: false
    jsonData:
      allowedHosts:
        - https://dev.wallet.naito.one
      httpHeaderName1: X-Admin-Token
    secureJsonData:
      httpHeaderValue1: $DEV_TOKEN
  - name: Wallet prod activity
    uid: wallet-prod-activity
    type: yesoreyeram-infinity-datasource
    url: https://wallet.naito.one
    editable: false
    jsonData:
      allowedHosts:
        - https://wallet.naito.one
      httpHeaderName1: X-Admin-Token
    secureJsonData:
      httpHeaderValue1: $PROD_TOKEN
YAML

sudo install -m 0640 -o root -g 472 /dev/stdin "$ROOT/provisioning/dashboards/naito.yaml" <<'YAML'
apiVersion: 1
providers:
  - name: naito Wallet
    folder: naito Wallet
    type: file
    disableDeletion: true
    allowUiUpdates: false
    options:
      path: /var/lib/grafana-dashboards
YAML

echo provisioned
