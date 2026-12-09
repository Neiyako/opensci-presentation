#!/usr/bin/env bash
# Build locally and publish the static output to the ECS release directory.
# The server keeps every release; `current` is switched atomically.
set -euo pipefail

HOST="${DEPLOY_HOST:-aliyun-ecs}"
STAMP="$(date +%Y%m%d%H%M%S)"
REMOTE_TMP="/tmp/opensci-presentation-$STAMP"
RELEASE="/var/www/opensci-presentation/releases/$STAMP"

npm run build

rsync -az --delete dist/ "$HOST:$REMOTE_TMP/"

ssh "$HOST" "
  set -euo pipefail
  sudo mkdir -p '$RELEASE'
  sudo cp -a '$REMOTE_TMP/.' '$RELEASE/'
  sudo ln -sfn '$RELEASE' /var/www/opensci-presentation/current
  rm -rf '$REMOTE_TMP'
  ls -la /var/www/opensci-presentation/current
"

echo "Deployed release $STAMP to $HOST"
echo "Verify: https://opensci.icu/"
