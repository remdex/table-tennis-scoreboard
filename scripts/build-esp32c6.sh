#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

FLASH="${1:-}"
LANG_CODE="${2:-}"

if [ -z "$FLASH" ] || [ -z "$LANG_CODE" ]; then
  echo "Usage: $0 <n8|n16> <en|lt>" >&2
  exit 1
fi

FLASH="$(echo "$FLASH" | tr '[:upper:]' '[:lower:]')"
LANG_CODE="$(echo "$LANG_CODE" | tr '[:upper:]' '[:lower:]')"

case "$FLASH" in
  n8)  FLASH_SIZE="8MB" ;;
  n16) FLASH_SIZE="16MB" ;;
  *)   echo "Unsupported flash target: $FLASH (use n8 or n16)" >&2; exit 1 ;;
esac

case "$LANG_CODE" in
  en|lt) ;;
  *) echo "Unsupported language: $LANG_CODE (use en or lt)" >&2; exit 1 ;;
esac

# Preserve production dist/ while building the /tennis/ Tasmota bundle
DIST_BAK=""
cleanup() {
  if [ -n "$DIST_BAK" ] && [ -d "$DIST_BAK" ]; then
    rm -rf "$ROOT_DIR/dist"
    mv "$DIST_BAK" "$ROOT_DIR/dist"
  fi
}
trap cleanup EXIT

if [ -d "$ROOT_DIR/dist" ]; then
  DIST_BAK="$(mktemp -d "${TMPDIR:-/tmp}/tt-dist-bak.XXXXXX")"
  rm -rf "$DIST_BAK"
  cp -a "$ROOT_DIR/dist" "$DIST_BAK"
fi

npm run build:tasmota -- --flash="$FLASH" --lang="$LANG_CODE"

# Restore dist/ immediately before Docker compile
cleanup
DIST_BAK=""

rm -rf "$ROOT_DIR/backend/esp32c6/web"
cp -r "$ROOT_DIR/dist-tasmota/gz" "$ROOT_DIR/backend/esp32c6/web"

MERGED_BIN="table-tennis-esp32c6-${FLASH}-${LANG_CODE}.bin"
FW_BIN="table-tennis-esp32c6-firmware-${FLASH}-${LANG_CODE}.bin"
WEB_BIN="table-tennis-esp32c6-web-${FLASH}-${LANG_CODE}.bin"

docker run --rm -v "$ROOT_DIR/backend/esp32c6:/project" -w /project espressif/idf:v5.4 bash -c \
  "idf.py build && cd build && esptool.py --chip esp32c6 merge_bin -o ../${MERGED_BIN} --flash_mode dio --flash_size ${FLASH_SIZE} @flash_args"

cp "$ROOT_DIR/backend/esp32c6/build/table_tennis_c6.bin" "$ROOT_DIR/backend/esp32c6/${FW_BIN}"
cp "$ROOT_DIR/backend/esp32c6/build/storage.bin" "$ROOT_DIR/backend/esp32c6/${WEB_BIN}"

if [ -d "$ROOT_DIR/public/firmware" ]; then
  cp "$ROOT_DIR/backend/esp32c6/${MERGED_BIN}" "$ROOT_DIR/public/firmware/${MERGED_BIN}"
fi

echo ""
echo "Built ESP32-C6 (${FLASH^^}, ${LANG_CODE^^}) artifacts:"
ls -lh \
  "$ROOT_DIR/backend/esp32c6/${MERGED_BIN}" \
  "$ROOT_DIR/backend/esp32c6/${FW_BIN}" \
  "$ROOT_DIR/backend/esp32c6/${WEB_BIN}"
