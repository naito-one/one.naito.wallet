#!/usr/bin/env bash
# Empty the dev deployment's database, then redeploy the dev app so it migrates the empty database from scratch
# Needed after the migrations were regenerated. Run it once CI has pushed the new image, or the deploy migrates with the old one
# Browsers that used dev still hold their old local database. Delete the site's IndexedDB in each of them
set -euo pipefail

VPS="${VPS:-ubuntu@dev.wallet.naito.one}"
SSH_KEY="${SSH_KEY:-$HOME/.ssh/id_infomaniak}"
# Coolify uuids of the dev app and the dev Postgres. Never put the prod ones here
DEV_APP=190vbhcb6qmyxrefbelm0twv
DEV_DB=6usip9qm3vi4dulvzpjkxxmh

read -r deployed status < <(ssh -i "$SSH_KEY" "$VPS" "coolify app deployments list $DEV_APP --format json | jq -r '.[0] | \"\(.created_at) \(.status)\"'")
echo "Last deploy of dev: $(date -d "$deployed" '+%Y-%m-%d %H:%M %Z'), $status"

read -rp "This deletes every account and wallet on dev. Type 'dev' to go on: " answer
if [ "$answer" != dev ]; then
  echo "Nothing changed"
  exit 1
fi

ssh -i "$SSH_KEY" "$VPS" bash -s <<EOF
set -euo pipefail
sudo docker exec -i $DEV_DB psql -U postgres -d one.naito.wallet -v ON_ERROR_STOP=1 <<'SQL'
DROP SCHEMA public CASCADE;
DROP SCHEMA IF EXISTS drizzle CASCADE;
-- the app connects as wallet, which can only create its tables in a schema it owns
CREATE SCHEMA public AUTHORIZATION wallet;
SQL
coolify deploy uuid $DEV_APP
EOF

echo "Database emptied and deploy queued. Follow it in Coolify, then delete the site's IndexedDB in every browser that used dev"
