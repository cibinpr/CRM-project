#!/usr/bin/env bash
set -euo pipefail

DEPLOY_DIR="${DEPLOY_DIR:-/home/$USER/crm-project}"
cd "$DEPLOY_DIR"

TARGET_COMMIT="${1:-}"
if [ -z "$TARGET_COMMIT" ]; then
  if [ -f .last_working_commit ]; then
    TARGET_COMMIT=$(cat .last_working_commit)
  else
    TARGET_COMMIT="HEAD~1"
  fi
fi

echo "Rolling back to commit: $TARGET_COMMIT"
git checkout "$TARGET_COMMIT"
docker compose up -d --build --remove-orphans

for i in $(seq 1 15); do
  if curl -fsS http://localhost:8000/api/health >/dev/null && curl -fsS http://localhost:3000 >/dev/null; then
    echo "Rollback healthy at $TARGET_COMMIT"
    exit 0
  fi
  sleep 2
done

echo "Rollback health check failed"
exit 1
