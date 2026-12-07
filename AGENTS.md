# Project Agent Guidelines

## Production Web Build (`dist/`)
- `dist/` serves the live web scoreboard (base path `/`).
- Running `npm run build:tasmota` builds into `dist/` with `BASE_PATH=/tennis/`. **Always back up and restore `dist/`** around Tasmota/ESP32-C6 builds (or use `scripts/build-esp32c6.sh`, which handles this automatically).
- After Web UI edits (`src/`, `public/`), run `npm run build` to update `dist/`.

## ESP32-C6 Firmware & LittleFS Builds (`N8` / `N16`, `EN` / `LT`)
Use the helper script for any ESP32-C6 build request (e.g., *"build n16 lt"*, *"build n8 en"*, *"build all"*):

```bash
./scripts/build-esp32c6.sh <n8|n16> <en|lt>
```

Examples:
- `./scripts/build-esp32c6.sh n16 lt` — 16 MB flash (`partitions.csv`, `16MB`), Lithuanian config HTML & default scoreboard language.
- `./scripts/build-esp32c6.sh n16 en` — 16 MB flash, English.
- `./scripts/build-esp32c6.sh n8 lt` — 8 MB flash (`partitions_n8.csv`, `8MB`), Lithuanian.
- `./scripts/build-esp32c6.sh n8 en` — 8 MB flash, English.

### Output Artifact Naming Convention
All binaries are placed side-by-side in `backend/esp32c6/` (git-ignored) and **always include both flash target (`n8`/`n16`) and language (`en`/`lt`)**. Do **not** delete other language or flash variants when building a new one:
- **Full merged USB image (flash at `0x0`):** `backend/esp32c6/table-tennis-esp32c6-<flash>-<lang>.bin`
- **Firmware OTA binary (`/tennis/ota`):** `backend/esp32c6/table-tennis-esp32c6-firmware-<flash>-<lang>.bin`
- **Web UI LittleFS OTA image (`/tennis/ota_web`):** `backend/esp32c6/table-tennis-esp32c6-web-<flash>-<lang>.bin`

### Notes
- Defaults live in `.env.tasmota` (`TT_LANG=en|lt`, `TT_FLASH=n16|n8`).
- Both `scores.mp3` and `scores_lt.mp3` are bundled into LittleFS so users can switch languages live in the scoreboard UI.
- Switching between `n8` and `n16` automatically regenerates `backend/esp32c6/sdkconfig.defaults.esp32c6` and clears `backend/esp32c6/sdkconfig` so ESP-IDF reconfigures cleanly.
