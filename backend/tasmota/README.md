# ESP32-C6 + Tasmota Installation Guide

Run the Table Tennis Scoreboard directly from an **ESP32-C6-N16** (16 MB flash) running Tasmota, with two Sonoff buttons (Zigbee SNZB-01P or wired GPIO) — no external PHP server required.

---

## Step 1: Flash Tasmota on the ESP32-C6-N16

1. Plug the ESP32-C6-N16 into your PC with a USB cable.
2. Open [https://tasmota.github.io/install/](https://tasmota.github.io/install/) in Chrome or Edge.
3. Choose the **ESP32-C6** firmware (select the **Zigbee** build if using Zigbee buttons like Sonoff SNZB-01P; otherwise standard Tasmota32-C6).
4. After flashing, connect the device to your Wi-Fi and open its IP address in your browser (e.g. `http://192.168.1.50`).

---

## Step 2: Build the Scoreboard Files on Your PC

From the project root directory, run:

```bash
# Full build with sound (~1.2 MB raw, fits easily on ESP32-C6-N16)
# Default language is read from .env.tasmota (TT_LANG=en or TT_LANG=lt)
npm run build:tasmota

# Optional: override language via CLI (en or lt)
npm run build:tasmota -- --lang=lt

# Optional: without sound (~451 KB raw / ~123 KB gz)
npm run build:tasmota:nosound
```

This creates `dist-tasmota/raw/` with 7 files:
- `index.html`
- `_astro/Game.js`
- `_astro/store.js`
- `_astro/client.js`
- `fonts/seven-segment.ttf`
- `fonts/sports-world.ttf`
- `sound/scores.mp3`

*(The Tasmota build automatically uses the `/tennis/` subpath, preconfigures Backlog URL to `/tennis/events`, and defaults to `TT_LANG` from `.env.tasmota`. Users can also switch between **EN** and **LT** anytime in the scoreboard menu or Setup.)*

---

## Step 3: Upload Files to Tasmota

1. In the Tasmota web UI, go to **Consoles → Manage File system**.
2. Upload all **7 files** from `dist-tasmota/raw/` directly into the root folder (no subfolders needed — `autoexec.be` maps `/tennis/...` URLs to those filenames).
3. Upload `backend/tasmota/autoexec.be`.
4. Go back to the Tasmota main menu and click **Restart**.

---

## Step 4: Connect Your Two Sonoff Buttons

### Option A: Zigbee Buttons (e.g. Sonoff SNZB-01P)
1. In Tasmota **Consoles → Console**, run:
   ```
   ZbPermitJoin 1
   ```
2. Hold the pairing button on each Sonoff button for ~5 seconds until it joins.

### Option B: Wired GPIO Buttons
1. Go to **Configuration → Configure Module** and assign two GPIO pins to **Button 1** and **Button 2**.
2. In **Consoles → Console**, run:
   ```
   SetOption73 1
   ```
   *(Decouples buttons from relays so they emit `SINGLE`, `DOUBLE`, and `HOLD` events.)*

---

## Step 5: Assign Player 1 & Player 2 Buttons

1. Open **`http://<esp32-ip>/tennis/config`** in your browser.
2. Press your **Player 1** button, refresh the page, and click **Use as Player 1**.
3. Press your **Player 2** button, refresh the page, and click **Use as Player 2**.

The mapping is saved permanently to `tt_config.json` on LittleFS. You can also use **Swap Player 1 & Player 2** on the config page, or use Tasmota Console commands:

| Command | Description |
| --- | --- |
| `TTButtons` | Show current `p1_button`, `p2_button`, and `last_button` |
| `TTSwapButtons` | Swap Player 1 and Player 2 buttons |
| `TTSetP1 <id>` | Assign a button ID to Player 1 (e.g. `Button1` or `0x1234`) |
| `TTSetP2 <id>` | Assign a button ID to Player 2 (e.g. `Button2` or `0x5678`) |

---

## Step 6: Play!

Open **`http://<esp32-ip>/tennis/`** on your tablet, phone, or TV:

- **Single press** → +1 point
- **Double press** → −1 point (correction)
- **Long press (hold)** → New / Restart game

---

## Wi-Fi & Offline / Away-From-Home Setup

Everything runs **100% locally** on the ESP32-C6 (no internet or external server required; timestamps automatically fall back to uptime milliseconds when offline).

### At Home (Local Network)
- Configure your home Wi-Fi as **AP1 (`SSId1`)** in **Configuration → Configure WiFi**.
- Your iPad stays on your home Wi-Fi and opens `http://<esp32-ip>/tennis/`. Even if your internet goes down, the scoreboard and buttons keep working locally.

### Away From Home (Recommended: Phone Hotspot as AP2)
Tasmota's default fallback hotspot (`WifiConfig 2`) only stays active for **~3 minutes** before rebooting to retry your home Wi-Fi — which will interrupt a match if you try to play on the fallback AP.

To avoid the 3-minute reboot when away from home:
1. Keep **AP1 (`SSId1`)** set to your home Wi-Fi.
2. In **Configuration → Configure WiFi**, set **AP2 (`SSId2`)** to your phone's personal hotspot (or a travel router).
3. *(Optional)* Before leaving home, if you want Tasmota to connect to AP2 immediately without trying AP1 first, run in **Console**:
   ```
   AP 2
   ```
   *(Run `AP 1` when you're back home, or leave it automatic — Tasmota will switch between AP1 and AP2 on its own.)*

With AP2 set to your phone's hotspot, Tasmota stays connected continuously with **no 3-minute timeout or reboots**, and your iPad simply connects to the same hotspot and opens `http://<esp32-ip>/tennis/`.

### 100% Standalone Hotspot (No Router & No Phone Hotspot)
Stock prebuilt Tasmota does not include a permanent standalone AP mode. If you want the ESP32-C6 itself to broadcast a permanent Wi-Fi hotspot (so only the ESP32-C6 + 2 Sonoff buttons + iPad are needed anywhere):

1. Compile Tasmota for ESP32-C6 with the Range Extender flag enabled in `user_config_override.h`:
   ```c
   #define USE_WIFI_RANGE_EXTENDER
   ```
2. Flash it, connect once to your home Wi-Fi, and upload the scoreboard files + `autoexec.be` via **Manage File system**.
3. Run the following in Tasmota **Console**:
   ```
   RgxSSId TableTennis
   RgxPassword yourpassword
   RgxAddress 192.168.10.1
   RgxState 1
   WifiConfig 5
   ```
   - `WifiConfig 5` prevents Tasmota from rebooting when your home Wi-Fi is out of range.
   - `RgxAddress` is only for the ESP32's own hotspot DHCP subnet — pick any subnet that **does not** match your home router's DHCP range (e.g. `192.168.10.1` or `192.168.44.1`). The scoreboard uses relative URLs (`/tennis/events`), so it works automatically on any IP/subnet.

You can then connect your iPad directly to the `TableTennis` Wi-Fi network and open:
- `http://192.168.10.1/tennis/` → Scoreboard
- `http://192.168.10.1/tennis/config` → Button config
- `http://192.168.10.1/` → Full Tasmota Web UI & File System manager


