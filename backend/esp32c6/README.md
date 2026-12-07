# ESP32-C6-N16 Native Zigbee + Wi-Fi Scoreboard Firmware

Standalone firmware for **ESP32-C6-N16** (16 MB flash) with:
- **Built-in Zigbee Coordinator** (pairs directly with **Sonoff SNZB-01P** buttons — no extra Zigbee dongle needed)
- **Wi-Fi Client (AP1 Home + optional AP2 Phone Hotspot)** with first-boot Wi-Fi setup portal
- **Pre-packed LittleFS** containing the entire `/tennis/` scoreboard (HTML, JS, fonts, and `scores.mp3`) — **no manual file uploading needed**

---

## Step 1: Flash the Single Merged Binary

The ready-to-flash merged image is:
- `backend/esp32c6/table-tennis-esp32c6-n16.bin` (flash to address **`0x0`**)

### Option A: Browser (Easiest — No Tools to Install)
1. Plug the ESP32-C6-N16 into your PC via USB.
2. Open [https://espressif.github.io/esptool-js/](https://espressif.github.io/esptool-js/) in Chrome or Edge.
3. Click **Connect** and select your ESP32-C6 serial port.
4. Set Flash Address to **`0x0`**, choose **`table-tennis-esp32c6-n16.bin`**, and click **Program**.
5. Press the **RESET** button on the ESP32-C6.

### Option B: Command Line (`esptool`)
```bash
esptool.py --chip esp32c6 -b 460800 write_flash --flash_mode dio --flash_size 16MB 0x0 backend/esp32c6/table-tennis-esp32c6-n16.bin
```

---

## Step 2: First-Boot Wi-Fi Setup
1. On first boot (no Wi-Fi saved yet), the ESP32-C6 creates an open (passwordless) setup Wi-Fi network:
   - **SSID:** `TableTennis-Setup` (no password)
2. Connect your phone/iPad/PC to `TableTennis-Setup` and open **`http://192.168.4.1/`**.
3. **Bookmark the unique IP lookup link** shown on the page (e.g. `https://tt.qu.lt/ip.php?h=<device-hash>`). Every time the ESP32-C6 connects to Wi-Fi, it automatically reports its local IP to this URL (editable or clearable in the form).
4. Enter your **Wi-Fi 1 (Home Wi-Fi)** and optionally **Wi-Fi 2 (Phone Hotspot)** for away-from-home games, then click **Save Wi-Fi & Reboot**.

*(To find the device offline on Apple/Windows/Linux devices, you can also open **`http://tabletennis.local/tennis/`** via mDNS. To reset Wi-Fi anytime later, hold the ESP32-C6's **BOOT** button on GPIO9 for 3 seconds.)*

---

## Step 3: Pair Your Two Sonoff SNZB-01P Buttons
1. Find the ESP32-C6's IP on your router (or serial monitor) and open **`http://<esp32-ip>/tennis/config`**.
2. Click **Open Zigbee Pairing (60s)** *(or short-press the ESP32-C6's **BOOT** button)*.
3. Hold the pairing button on each **Sonoff SNZB-01P** for ~5 seconds until it joins.
4. Press the first button, refresh `/tennis/config`, and click **Use as Player 1**.
5. Press the second button, refresh `/tennis/config`, and click **Use as Player 2**.

*(Saved permanently in NVS flash — survives reboots.)*

---

## Step 4: Play (Local Scoreboard or Third-Party URL)

### Option A: Local Scoreboard (Default)
Open **`http://<esp32-ip>/tennis/`** on your iPad/TV/phone:
- **Single press** → +1 point
- **Double press** → −1 point (correction)
- **Long press (hold)** → New / Restart game

### Option B: Third-Party URL / Webhook Mode
In **`http://<esp32-ip>/tennis/config`**, you can set a **Third-Party URL** (e.g. `https://example.com/payload.php` or `https://example.com/hook/{type}`):
- Button clicks are sent immediately via **HTTP(S) GET** (`?type=1..5`, or replacing `{type}` if present) instead of being stored locally.
- **SSL certificates are ignored** (self-signed/custom HTTPS certs work out of the box).
- **Maximum 5 seconds** total timeout for connecting and sending the request.
- **No local backlog** of button clicks is stored (and clicks arriving while a request is already in flight are not queued).
- Clear the URL in `/tennis/config` at any time to switch back to the local scoreboard.

---

## Board LED Status Indicators (Onboard RGB LED on GPIO 8)

| Scenario | LED Behavior |
| --- | --- |
| **Booting** | **Solid Yellow** |
| **Access Point mode** (waiting for Wi-Fi setup on `TableTennis-Setup`) | **Slow Blinking Blue** (0.5 s on / 0.5 s off) |
| **Connecting to Wi-Fi** (or reconnecting after disconnect) | **Blinking Cyan** (0.25 s on / 0.25 s off) |
| **Zigbee Pairing mode** (permit join open) | **Fast Blinking Purple** (0.15 s on / 0.15 s off) |
| **Connected to Wi-Fi & waiting for button click** | **Off** |
| **Zigbee button click** (local mode) | **Brief Green Blink** (~180 ms) |
| **Sending third-party URL request** | **Solid Green** while connecting & sending (max 5 s), then **Off** |

---

## OTA Updates (Wi-Fi — Preserves All Settings)
Once you have flashed the OTA-enabled merged binary once via USB, you can update the firmware or web UI directly from **`http://<esp32-ip>/tennis/config`** (**Section 4: OTA Update**) without losing Wi-Fi credentials, paired Zigbee buttons, or webhook settings:
- **Firmware update:** Upload `backend/esp32c6/build/table_tennis_c6.bin` (writes to the inactive `ota_0`/`ota_1` slot with automatic bootloader rollback if a bad image fails to boot).
- **Web UI update:** Upload `backend/esp32c6/build/storage.bin` (replaces the LittleFS `/tennis/` partition while keeping `nvs` and Zigbee NVRAM untouched).

## Multilanguage Support (EN / LT)
- **Scoreboard Web UI (`/tennis/`):** Supports **English (`EN`)** and **Lithuanian (`LT`)** via the bottom-right menu (`EN | LT`) or **Setup → Language** (saved in browser `localStorage`).
- **Firmware Config HTML (`/tennis/config`):** Set `TT_LANG=en` or `TT_LANG=lt` in `.env.tasmota` (in the repository root) before running `npm run build:tasmota`. The build script sets the scoreboard's default language and generates `backend/esp32c6/main/tt_lang_config.h` so only the selected language's HTML strings are compiled into the firmware.

## Flash Size (`N16` vs `N8`) & Language (`.env.tasmota`)
Set `TT_LANG` (`en` or `lt`) and `TT_FLASH` (`n16` for 16 MB or `n8` for 8 MB) in `.env.tasmota` (or override via CLI flags `--lang=lt --flash=n8`). Both `N16` (`partitions.csv`) and `N8` (`partitions_n8.csv`) include dual OTA (`ota_0` + `ota_1`) and LittleFS (`storage`).

## Rebuilding Firmware After Web UI or Language Changes
```bash
# Optional: set TT_LANG=lt|en and TT_FLASH=n16|n8 in .env.tasmota, or pass -- --lang=lt --flash=n8
npm run build:tasmota
rm -rf backend/esp32c6/web && cp -r dist-tasmota/gz backend/esp32c6/web
# Use --flash_size 8MB for N8 or --flash_size 16MB for N16
docker run --rm -v "$(pwd)/backend/esp32c6:/project" -w /project espressif/idf:v5.4 bash -c \
  "idf.py build && cd build && esptool.py --chip esp32c6 merge_bin -o ../table-tennis-esp32c6-n16.bin --flash_mode dio --flash_size 16MB @flash_args"
```
