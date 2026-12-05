# Improvements

* Introduction how everything works - https://youtu.be/WpFh3e7tAFg
* Watch how live it's used - https://youtu.be/vLBiCExWjcY
* Live version - https://tt.qu.lt/

# ESP32-C6-N16 + Sonoff SNZB-01P (Standalone Local Setup)

Run the scoreboard 100% locally on an **ESP32-C6-N16** (16 MB flash) with built-in Zigbee Coordinator for two **Sonoff SNZB-01P** buttons — no external server or internet required.

* **Ready-to-flash binary:** `backend/esp32c6/table-tennis-esp32c6-n16.bin` (includes bootloader, 16 MB partition table, Zigbee + Wi-Fi firmware, and LittleFS with all `/tennis/` files + `scores.mp3`)
* **Full flashing & rebuild guide:** [backend/esp32c6/README.md](backend/esp32c6/README.md)
* **Tasmota Berry guide (for Sonoff ZBBridge Pro or wired GPIO buttons):** [backend/tasmota/README.md](backend/tasmota/README.md)

### Quick Start (ESP32-C6-N16)
1. **Flash** `backend/esp32c6/table-tennis-esp32c6-n16.bin` to offset `0x0` using [esptool-js](https://espressif.github.io/esptool-js/) in Chrome/Edge or:
   ```bash
   esptool.py --chip esp32c6 -b 460800 write_flash --flash_mode dio --flash_size 16MB 0x0 backend/esp32c6/table-tennis-esp32c6-n16.bin
   ```
2. **First boot:** Connect to open Wi-Fi `TableTennis-Setup` (no password), open `http://192.168.4.1/`, bookmark the shown IP lookup link (`https://tt.qu.lt/ip.php?h=<hash>`), enter your Home Wi-Fi (and optional Phone Hotspot as Wi-Fi 2), and click **Save Wi-Fi & Reboot**.
3. **Find & Pair SNZB-01P buttons:** Open your bookmarked `https://tt.qu.lt/ip.php?h=<hash>` link (or **`http://tabletennis.local/tennis/config`** via mDNS), click **Open Zigbee Pairing (60s)** (or short-press the ESP32-C6 **BOOT** button), hold each SNZB-01P button to pair, then assign **Player 1** and **Player 2**.
4. **Play:** Open `http://<esp32-ip>/tennis/` on your iPad/TV/phone (`Single` = +1, `Double` = −1, `Hold` = New Game). Optionally set a **Third-Party URL** in `/tennis/config` to forward clicks via HTTP(S) GET (`?type=1..5`, SSL certs ignored, max 5 s timeout, no local backlog). Hold the ESP32-C6 **BOOT** button for 3 seconds anytime to reset Wi-Fi.

### Onboard LED Status Indicators (GPIO 8)
| Status | LED Behavior |
| --- | --- |
| **Booting** | Solid Yellow |
| **Access Point mode (Wi-Fi setup)** | Slow Blinking Blue (0.5 s) |
| **Connecting / Reconnecting to Wi-Fi** | Blinking Cyan (0.25 s) |
| **Zigbee Pairing mode** | Fast Blinking Purple (0.15 s) |
| **Connected to Wi-Fi & idle** | Off |
| **Zigbee button click** | Brief Green Blink |
| **Sending third-party URL request** | Solid Green while in progress (max 5 s), then Off |

### Multilanguage Support (EN / LT)
- **Web Scoreboard UI:** Switch between **English (`EN`)** and **Lithuanian (`LT`)** directly from the bottom-right menu (`EN | LT`) or in **Setup → Language** (saved in `localStorage`).
- **Tasmota & ESP32-C6 Firmware Build:** Set `TT_LANG=en` or `TT_LANG=lt` in `.env.tasmota` (or pass `-- --lang=lt` to `npm run build:tasmota`). This sets the scoreboard's default language and generates `backend/esp32c6/main/tt_lang_config.h` so the ESP32-C6 `/tennis/config` HTML is compiled in that language.

### Compiling Firmware Locally (Docker — Recommended)
Requires only **Node.js** and **Docker** (no local ESP-IDF installation needed):

```bash
# 0. (Optional) Choose firmware HTML & default scoreboard language in .env.tasmota:
#    TT_LANG=en   (or TT_LANG=lt)

# 1. Build the /tennis/ web bundle (HTML, JS, fonts, scores.mp3)
npm install
npm run build:tasmota

# 2. Copy the gzipped web bundle into the ESP32 LittleFS folder
rm -rf backend/esp32c6/web && cp -r dist-tasmota/gz backend/esp32c6/web

# 3. Compile ESP32-C6-N16 firmware + LittleFS image and merge into one .bin
docker run --rm -v "$(pwd)/backend/esp32c6:/project" -w /project espressif/idf:v5.4 bash -c \
  "idf.py set-target esp32c6 && idf.py build && cd build && esptool.py --chip esp32c6 merge_bin -o ../table-tennis-esp32c6-n16.bin --flash_mode dio --flash_size 16MB @flash_args"
```

*(On subsequent rebuilds you can omit `idf.py set-target esp32c6 &&` for much faster incremental builds.)*

The compiled single-file image is written to `backend/esp32c6/table-tennis-esp32c6-n16.bin`.

# Table Tennis Scoreboard

This is the source for my [Table Tennis Scoreboard](https://tabletennisscoreboard.com)
website. It uses [eleventy](https://www.11ty.dev/) as a
static site generator, [Tailwind](http://tailwindcss.com/) for styling, 
[AlpineJS](https://alpinejs.dev/) for all the state management and game logic,
and is hosted on [Netlify](https://www.netlify.com/).

Go [have a play](https://tabletennisscoreboard.com) or [read
about the functionality](https://tabletennisscoreboard.com/help).


