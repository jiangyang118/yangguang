#!/usr/bin/env bash
set -euo pipefail
FILE=${1:-backup.sql}
cat "$FILE" | docker compose exec -T postgres psql -U postgres -d canteen
echo "Restored from $FILE"

