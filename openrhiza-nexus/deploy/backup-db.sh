#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/home/eljja/OpenRhiza/openrhiza-nexus"
DB_PATH="${OPENRHIZA_DB_PATH:-$APP_DIR/data/openrhiza.db}"
BACKUP_DIR="$APP_DIR/backups"
RETENTION_DAYS=14
STAMP="$(date +%Y%m%d-%H%M%S)"
OUT_FILE="$BACKUP_DIR/openrhiza-$STAMP.db"

mkdir -p "$BACKUP_DIR"

node -e '
const { DatabaseSync } = require("node:sqlite");
const db = new DatabaseSync(process.argv[1]);
const safeOut = process.argv[2].replace(/\x27/g, "\x27\x27");
db.exec(`VACUUM INTO \x27${safeOut}\x27`);
' "$DB_PATH" "$OUT_FILE"

gzip -f "$OUT_FILE"
find "$BACKUP_DIR" -type f -name 'openrhiza-*.db.gz' -mtime +"$RETENTION_DAYS" -delete
echo "[backup] Created ${OUT_FILE}.gz"
