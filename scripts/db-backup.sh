#!/usr/bin/env bash
set -euo pipefail
FILE=${1:-backup.sql}
docker compose exec -T postgres pg_dump -U postgres -d canteen > "$FILE"
echo "Backup written to $FILE"

