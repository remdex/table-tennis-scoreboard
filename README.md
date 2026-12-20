*Language: **English** | [Lietuvių](README.lt.md)*

# Improvements

* Introduction how everything works - https://youtu.be/N5AVXLz9Qps
* Watch how live it's used - https://youtu.be/vLBiCExWjcY
* Live version - https://tt.qu.lt/
* 1-Click ESP32-C6 Web Flasher (N16 / N8, EN / LT) - https://tt.qu.lt/flash/


# What Games Can It Be Used For?

Although originally built for **Table Tennis**, this is a flexible **2-player / 2-team digital scoreboard** that works for almost any point-based sport or game. You can run it directly in any browser (phone, iPad/tablet, laptop, or TV via touch, mouse, keyboard, or Bluetooth remote) — or hands-free with wireless **Sonoff SNZB-01P** Zigbee buttons (100% offline on an **ESP32-C6**, or over the internet via `https://tt.qu.lt/`).

Pick a built-in **1-click preset** in **Setup → Sport Preset**, or customize any rule yourself:

| Sport / Game | Built-in Preset Rules | Other Similar Games It Fits |
| --- | --- | --- |
| **Table Tennis** *(default)* | 11 pts, win by 2, best of 5 sets, serve alternates every 2 pts (every 1 at deuce), switch sides | Ping-pong, classic 21-point table tennis (set Winning Score to `21`) |
| **Volleyball** | 25 pts, win by 2, best of 5 sets, rally scoring (last scorer serves), switch sides | Beach volleyball (21 pts, best of 3), footvolley, sepak takraw |
| **Badminton** | 21 pts, win by 2, best of 3 sets, last scorer serves, switch sides | Crossminton / speedminton, casual net games |
| **Pickleball** | 11 pts, win by 2, best of 3 sets, rally scoring (last scorer serves), switch sides | Singles/doubles rally-scoring pickleball, backyard racket games |
| **Squash** | 11 pts, win by 2, best of 5 sets, last scorer serves (PAR-11), no side swap | Racquetball (set Winning Score to `15`), Squash-57 |
| **Basketball / Football** | Unlimited points (`Winning Score = 0`), single game (hides Sets column), server tracking off, auto-scales 3-digit scores (`100+`) | Soccer, futsal, handball, ice/floor hockey, rugby, ultimate frisbee, foosball, cornhole, pool/billiards, board & card games |
| **Custom Rules** | Mix and match **Winning Score** (`0` = unlimited), **Win by Two**, **Match Length** (1 to any odd number of sets), **Server Tracking** (`Alternate every 2 pts` / `Last scorer serves` / `Off`), **Switch Sides**, and **Carry Buttons** | Any 2-player or 2-team point-based game |

**Works across all games:**
- **Flexible controls:** Touchscreen / mouse clicks, customizable keyboard or Bluetooth presentation remote keys, or wireless Zigbee buttons (`Single` = +1, `Double` = −1, `Hold` = New Game).
- **Voice & multilanguage support:** Spoken score announcements and UI in **English (`EN`)** and **Lithuanian (`LT`)**.
- **Custom look:** Editable player/team names, custom scoreboard colors (background, text, borders, serve indicator), optional on-screen score buttons, fullscreen mode, and automatic scaling for 3-digit scores (`100+`).


# 1-Click Flashing (No Software Needed)

Have a brand-new **ESP32-C6-N16** (16 MB) or **ESP32-C6-N8** (8 MB)? Flash it straight from your browser in ~30 seconds — no downloads, no command line, no Python:

1. Plug the ESP32-C6 into your computer via USB *(if it doesn't show up, hold the **BOOT** button while plugging in or pressing **RST**)*.
2. Open **[https://tt.qu.lt/flash/](https://tt.qu.lt/flash/)** in desktop **Google Chrome** or **Microsoft Edge** *(also accessible from **Setup → ESP32-C6 Firmware → Flash ESP32-C6**)*.
3. Choose your board (**N16** or **N8**) and language (**EN** or **LT**), click **Connect & Flash ESP32-C6**, select the USB serial port, and wait for it to finish.
4. Press **RST** on the board and continue with the 4 steps below!

> **Tip — Most reliable flashing method (CLI / AI assistant):** Web Serial flashing in the browser is convenient, but the most reliable way to flash is via CLI (`esptool.py`). If you don't want to figure out USB ports or commands yourself, install an AI CLI agent such as **Google Antigravity (`agy`)** or **Gemini CLI**, plug in your ESP32-C6, and simply ask it to flash this firmware — it will automatically detect the serial port, install `esptool` if needed, and flash the board for you.

# Stupid Simple Instructions if you have already flashed ESP32-C6-N16/N8

Already have an ESP32-C6-N16/N8 flashed with this firmware and two **Sonoff SNZB-01P** Zigbee buttons? Follow these 4 steps — no coding or flashing needed:

1. **Plug in USB power**
   - Connect the ESP32-C6 to any USB charger, power bank, phone, or TV USB port. *(Note: the ESP32-C6 board has two USB ports — when connecting to a mobile phone, use the **`CH343`** port.)*
   - **Power bank tip:** Use a **USB-C to USB-C** cable rather than USB-A to USB-C — USB-A ports on power banks can be unreliable or fail to power the board properly.
   - The LED lights up **solid yellow** (booting) and then **slowly blinks blue** (ready for Wi-Fi setup).
2. **Connect to Wi-Fi**
   - On your phone or laptop, join the open Wi-Fi network **`TableTennis-Setup`** (no password).
   - Open **`http://192.168.4.1/`** in your browser.
   - **Bookmark** the personal IP lookup link shown on the page (`https://tt.qu.lt/ip.php?h=...`) so you can always find the device IP later.
   - Enter your **Wi-Fi 1** name (SSID) and password (and optionally a **Wi-Fi 2** backup, e.g., your phone's hotspot), then click **Save Wi-Fi & Reboot**.
   - Wait a few seconds: the LED blinks **cyan** while connecting and turns **off** once connected.
3. **Pair your 2 Zigbee buttons**
   - Reconnect your phone/tablet to your normal Wi-Fi and open your bookmarked **`https://tt.qu.lt/ip.php?h=...`** link (or **`http://tabletennis.local/tennis/config`**).
   - Click **Open Zigbee Pairing (180s)** — or short-press the **`BOOT`** button on the ESP32-C6 (LED blinks **purple** fast).
   - **Player 1 button:** Put the first Sonoff SNZB-01P into pairing mode by holding the **small button on its side** for **5 seconds** until its LED blinks. Refresh the config page and click **Use as Player 1**.
   - **Player 2 button:** Put the second Sonoff SNZB-01P into pairing mode by holding the **small button on its side** for **5 seconds** until its LED blinks. Refresh the config page and click **Use as Player 2**.
   - *(If they end up reversed, click **Swap Player 1 & Player 2**.)*
4. **Play!**
   - Click **← Open Scoreboard** (or open `http://<esp32-ip>/tennis/` or `http://tabletennis.local/tennis/` on your iPad/TV/phone).
   - **Single click** = `+1` point · **Double click** = `−1` point · **Long hold** = `New game`.
   - Switch language (**EN | LT**) anytime from the bottom-right menu or **Setup → Language**.
5. *(Optional)* **Use the hosted scoreboard at `https://tt.qu.lt/` (Remote Payload)**
   - Want to open the scoreboard from **`https://tt.qu.lt/`** instead of the local ESP32 IP (e.g., from another network or any browser)?
   - Pick any unique secret word/hash (e.g. `my-secret-table-42`).
   - In ESP32-C6 `/tennis/config` → **2. Button Click Target (Third-Party URL)**, check **Payload activated**, enter:
     ```
     http://tt.qu.lt/payload.php?hash=YOUR_HASH
     ```
     and click **Save Target URL**. *(Tip: `http://` (non-HTTPS) is supported for the ESP32-C6 sender and saves ~0.5 seconds per click by skipping the TLS handshake; `https://` also works.)*
   - Open **`https://tt.qu.lt/`** → **Setup → Game Flow Backlog**, set **Backlog URL** to `https://tt.qu.lt/payload.php?hash=YOUR_HASH`, and choose a **Polling Interval** (e.g. `0.5 s`).

> **Need to change Wi-Fi or re-pair later?** Short-press **`RST`** to reboot, short-press **`BOOT`** to toggle Zigbee pairing (180 s), or hold **`BOOT` for 3 seconds** to clear Wi-Fi and return to `TableTennis-Setup` (your paired buttons stay saved).
>
> **Zigbee button stopped responding after a restart?** Quick fix: short-press **`BOOT`** on the ESP32-C6 (the LED starts flashing **purple**), then hold the **small button on the side** of the Sonoff button for **5 seconds** — it will automatically re-pair with no need to open or adjust any settings.


# ESP32-C6-N16 + Sonoff SNZB-01P (Standalone Local Setup)

Run the scoreboard 100% locally on an **ESP32-C6-N16** (16 MB flash) with built-in Zigbee Coordinator for two **Sonoff SNZB-01P** buttons — no external server or internet required.

* **Ready-to-flash binary:** `backend/esp32c6/table-tennis-esp32c6-n16.bin` (includes bootloader, 16 MB partition table, Zigbee + Wi-Fi firmware, and LittleFS with all `/tennis/` files + `scores.mp3`)
* **Full flashing & rebuild guide:** [backend/esp32c6/README.md](backend/esp32c6/README.md)
* **Tasmota Berry guide (for Sonoff ZBBridge Pro or wired GPIO buttons):** [backend/tasmota/README.md](backend/tasmota/README.md)
* **SMLIGHT SLZB-06U (`zHub` Berry webhook script):** [backend/slzb/tennis_webhook.be](backend/slzb/tennis_webhook.be)

### Quick Start (ESP32-C6-N16 / N8)
1. **Flash (easiest):** Open **[https://tt.qu.lt/flash/](https://tt.qu.lt/flash/)** in Chrome/Edge, pick **N16** or **N8** and **EN** or **LT**, and click **Connect & Flash ESP32-C6**.
   *(Or flash manually to offset `0x0` using [esptool-js](https://espressif.github.io/esptool-js/) or `esptool.py`:)*
   ```bash
   esptool.py --chip esp32c6 -b 460800 write_flash --flash_mode dio --flash_size 16MB 0x0 backend/esp32c6/table-tennis-esp32c6-n16-en.bin
   ```
2. **First boot:** Connect to open Wi-Fi `TableTennis-Setup` (no password), open `http://192.168.4.1/`, bookmark the shown IP lookup link (`https://tt.qu.lt/ip.php?h=<hash>`), enter your Home Wi-Fi (and optional Phone Hotspot as Wi-Fi 2), and click **Save Wi-Fi & Reboot**.
3. **Find & Pair SNZB-01P buttons:** Open your bookmarked `https://tt.qu.lt/ip.php?h=<hash>` link (or **`http://tabletennis.local/tennis/config`** via mDNS), click **Open Zigbee Pairing (180s)** (or short-press the ESP32-C6 **BOOT** button), trigger pairing on each SNZB-01P by holding the **small button on the side** for 5 s until its LED blinks, then assign **Player 1** and **Player 2**.
4. **Play:** Open `http://<esp32-ip>/tennis/` on your iPad/TV/phone (`Single` = +1, `Double` = −1, `Hold` = New Game). Optionally set a **Third-Party URL** in `/tennis/config` to forward clicks via HTTP(S) GET (`?type=1..5`, SSL certs ignored, max 5 s timeout, no local backlog). Hold the ESP32-C6 **BOOT** button for 3 seconds anytime to reset Wi-Fi.

### Onboard Buttons (`BOOT` & `RST`)
| Button / Action | Behavior |
| --- | --- |
| **`BOOT` (GPIO 9) — Short press** | Toggles Zigbee pairing mode on/off: opens pairing for **180 s** (fast blinking purple LED) or closes it early if already open. Active in normal mode (after Wi-Fi is configured). |
| **`BOOT` (GPIO 9) — Hold 3 seconds** | Clears saved Wi-Fi credentials (`Wi-Fi 1` & `Wi-Fi 2`) and reboots into Setup AP mode (`TableTennis-Setup`, `http://192.168.4.1/`). Paired Zigbee buttons and other settings are preserved. |
| **`RST` — Short press** | Hardware reboots the ESP32-C6 immediately without erasing any saved settings. |
| **Hold `BOOT` + press & release `RST`** | Enters ROM bootloader (download) mode for manual USB firmware flashing. |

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
# 0. (Optional) Choose language and flash size in .env.tasmota:
#    TT_LANG=en   (or TT_LANG=lt)
#    TT_FLASH=n16 (16 MB, or TT_FLASH=n8 for 8 MB ESP32-C6-N8)

# 1. Build the /tennis/ web bundle (HTML, JS, fonts, scores.mp3, scores_lt.mp3)
#    (You can also override via CLI: npm run build:tasmota -- --lang=lt --flash=n8)
npm install
npm run build:tasmota

# 2. Copy the gzipped web bundle into the ESP32 LittleFS folder
rm -rf backend/esp32c6/web && cp -r dist-tasmota/gz backend/esp32c6/web

# 3. Compile ESP32-C6 firmware + LittleFS image and merge into one .bin
#    (Use --flash_size 8MB if TT_FLASH=n8; 16MB if TT_FLASH=n16)
docker run --rm -v "$(pwd)/backend/esp32c6:/project" -w /project espressif/idf:v5.4 bash -c \
  "idf.py set-target esp32c6 && idf.py build && cd build && esptool.py --chip esp32c6 merge_bin -o ../table-tennis-esp32c6-n16.bin --flash_mode dio --flash_size 16MB @flash_args"
```

*(On subsequent rebuilds you can omit `idf.py set-target esp32c6 &&` for much faster incremental builds.)*

The compiled single-file image is written to `backend/esp32c6/table-tennis-esp32c6-n16.bin`.

# Remote Payload Handling (Web Scoreboard)

The web scoreboard can receive button clicks (point, decrease, new game) from any sender (Home Assistant, ESP32-C6 **Third-Party URL**, Tasmota, scripts, ...) through a small PHP "payload handler". The sender calls the handler with an event type; the scoreboard polls the handler and applies the new events.

```
Button / Home Assistant / ESP32 --GET payload.php?type=N&hash=H-->  payload handler  <--polls payload.php?hash=H--  Scoreboard (Setup → Backlog URL)
```

**Event types:** `1` Player 1 +1, `2` Player 2 +1, `3` Player 1 −1, `4` Player 2 −1, `5` New game.

### Option A: Use the hosted handler `https://tt.qu.lt` (no setup)

1. **Pick your own unique hash** (1–64 chars of `A-Z a-z 0-9 _ -`), e.g. generate one with `openssl rand -hex 8`. Use a long random value: anyone who knows the hash can send events to or read your queue. Do not reuse the hash from the examples.
2. **Scoreboard:** open the scoreboard → **Setup → Game Flow Backlog** and set **Backlog URL** to:
   ```
   https://tt.qu.lt/payload.php?hash=YOUR_HASH
   ```
   and choose a **Polling Interval** (0.5 / 1 / 1.5 s).
3. **Sender:** make your buttons call (HTTP GET):
   ```
   https://tt.qu.lt/payload.php?type=1&hash=YOUR_HASH   # Player 1 scored
   https://tt.qu.lt/payload.php?type=2&hash=YOUR_HASH   # Player 2 scored
   https://tt.qu.lt/payload.php?type=3&hash=YOUR_HASH   # Player 1 decrease
   https://tt.qu.lt/payload.php?type=4&hash=YOUR_HASH   # Player 2 decrease
   https://tt.qu.lt/payload.php?type=5&hash=YOUR_HASH   # New game
   ```
   - **ESP32-C6:** in `http://<esp32-ip>/tennis/config` set **Third-Party URL** to `http://tt.qu.lt/payload.php?hash=YOUR_HASH` (or `https://...`); the device appends `&type=1..5` itself. Using non-HTTPS (`http://`) skips the TLS handshake on the ESP32-C6 and saves ~0.5 s between button click and payload delivery.
   - **Home Assistant:**
     ```yaml
     shell_command:
       player_1_scored: 'curl -k "https://tt.qu.lt/payload.php?type=1&hash=YOUR_HASH"'
       player_2_scored: 'curl -k "https://tt.qu.lt/payload.php?type=2&hash=YOUR_HASH"'
       player_1_decrease: 'curl -k "https://tt.qu.lt/payload.php?type=3&hash=YOUR_HASH"'
       player_2_decrease: 'curl -k "https://tt.qu.lt/payload.php?type=4&hash=YOUR_HASH"'
       restart_game: 'curl -k "https://tt.qu.lt/payload.php?type=5&hash=YOUR_HASH"'
     ```
4. **Test:** run `curl "https://tt.qu.lt/payload.php?type=1&hash=YOUR_HASH"` — the scoreboard should add a point to Player 1.

> Events are consumed once: reading `payload.php?hash=...` returns the queued events and clears them, so use one scoreboard per hash. Open it only in the dashboard (or `curl` for testing, which will consume events).

### Option B: Host your own payload handler (Single Web Root via `dist/`)

1. Run `npm install && npm run build`. This builds the web app into `dist/` and automatically generates `dist/payload.php` and `dist/ip.php` entrypoints that load `../backend/php/` — no manual file copying needed, and `backend/php/backends/settings/` & `storage/` stay safely **outside** the web root.
2. Point your PHP 8+ web server (`root` in Nginx or `DocumentRoot` in Apache) directly to `dist/` (HTTPS recommended). Example Nginx block:
   ```nginx
   server {
       listen 443 ssl;
       server_name your-domain.com;
       root /path/to/table-tennis-scoreboard/dist;
       index index.html index.php;

       location / {
           try_files $uri $uri/ =404;
       }

       location ~ \.php$ {
           try_files $uri =404;
           fastcgi_pass unix:/run/php/php8.3-fpm.sock;
           fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
           include fastcgi_params;
       }
   }
   ```
3. **Storage** (see `backend/php/backends/settings/db_config.php`; don't put secrets in it):
   - **JSON files (default):** works out of the box, no configuration needed. Make `backend/php/backends/storage/` writable by the web server user.
   - **MySQL:** create the `tt` database and tables with `mysql -u USER -p < backend/php/backends/doc/schema.sql`, then copy `backend/php/backends/settings/db_config.local.example.php` to `db_config.local.php` (git-ignored) and fill in your credentials (or use `TT_DB_*` environment variables).
4. Use `https://your-domain/payload.php?hash=YOUR_HASH` as the **Backlog URL** and as the sender URL, exactly as in Option A.
5. *(Optional)* Point the ESP32-C6 **IP notify URL** to `https://your-domain/ip.php?h={hash}&ip={ip}` so the lookup page works from your own server.
6. *(Optional, build time)* Set `PUBLIC_BACKLOG_URL` when building the web app to pre-fill the Backlog URL.

Full API and backend details: [backend/php/README.md](backend/php/README.md).

# SMLIGHT SLZB-06U (Standalone `zHub` Mode + Berry Script)

If you use an **SMLIGHT SLZB-06U** running **SLZB-OS**, you can pair two **Sonoff SNZB-01P** buttons directly on the coordinator and forward clicks straight to your payload handler — no Home Assistant or Zigbee2MQTT needed.

* **Script:** [backend/slzb/tennis_webhook.be](backend/slzb/tennis_webhook.be)

### Setup
1. In the SLZB-OS web UI, switch the coordinator to **Zigbee Hub (`zHub`)** mode.
2. Pair both **Sonoff SNZB-01P** buttons in **Zigbee Hub** and name them `Player1` and `Player2` (or update `P1_NAME` / `P2_NAME` in the script).
3. Open **Scripts** in SLZB-OS, paste [backend/slzb/tennis_webhook.be](backend/slzb/tennis_webhook.be), set `TARGET_URL` to your payload handler URL (e.g. `https://tt.qu.lt/payload.php?hash=YOUR_HASH` — if using `?hash=...`, change `?type=` to `&type=` on line 34), save, and enable auto-start.
4. Button actions are sent via HTTP(S) GET (`single` → `+1`, `double` → `−1`, `long`/`hold` → `New game`).

*(Note: on newer SLZB-OS firmware v3.3.5+, `HTTP.open(url, "get", 256, false)` also accepts the 4th stream-mode boolean parameter; older versions use the 3-argument form `HTTP.open(url, "get", 256)` as in the script.)*

# Table Tennis Scoreboard

This is the source for the [Table Tennis Scoreboard](https://tt.qu.lt/) hosted at
**https://tt.qu.lt/**. It uses [Astro](https://astro.build/) with
[SolidJS](https://www.solidjs.com/) for the state management and game logic, and
[Tailwind](https://tailwindcss.com/) for styling. Source code:
[remdex/table-tennis-scoreboard](https://github.com/remdex/table-tennis-scoreboard).

Go [have a play](https://tt.qu.lt/) or [read about the functionality](https://tt.qu.lt/help).

## Credits

Maintained by [Remigijus Kiminas](https://github.com/remdex). Based on the original
[Table Tennis Scoreboard](https://github.com/rickh94/table-tennis-scoreboard) by
[Rick Henry](https://github.com/rickh94), used under the [MIT License](LICENSE).
