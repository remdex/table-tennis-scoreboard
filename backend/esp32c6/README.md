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
1. On first boot (no Wi-Fi saved yet), the ESP32-C6 creates a setup Wi-Fi network:
   - **SSID:** `TableTennis-Setup`
   - **Password:** `tennis1234`
2. Connect your phone/iPad/PC to `TableTennis-Setup` and open **`http://192.168.4.1/`**.
3. Enter your **Wi-Fi 1 (Home Wi-Fi)** and optionally **Wi-Fi 2 (Phone Hotspot)** for away-from-home games, then click **Save Wi-Fi & Reboot**.

*(To reset Wi-Fi anytime later, hold the ESP32-C6's **BOOT** button on GPIO9 for 3 seconds.)*

---

## Step 3: Pair Your Two Sonoff SNZB-01P Buttons
1. Find the ESP32-C6's IP on your router (or serial monitor) and open **`http://<esp32-ip>/tennis/config`**.
2. Click **Open Zigbee Pairing (60s)** *(or short-press the ESP32-C6's **BOOT** button)*.
3. Hold the pairing button on each **Sonoff SNZB-01P** for ~5 seconds until it joins.
4. Press the first button, refresh `/tennis/config`, and click **Use as Player 1**.
5. Press the second button, refresh `/tennis/config`, and click **Use as Player 2**.

*(Saved permanently in NVS flash — survives reboots.)*

---

## Step 4: Play!
Open **`http://<esp32-ip>/tennis/`** on your iPad/TV/phone:
- **Single press** → +1 point
- **Double press** → −1 point (correction)
- **Long press (hold)** → New / Restart game

---

## Rebuilding Firmware After Web UI Changes
```bash
npm run build:tasmota
rm -rf backend/esp32c6/web && cp -r dist-tasmota/gz backend/esp32c6/web
docker run --rm -v "$(pwd)/backend/esp32c6:/project" -w /project espressif/idf:v5.4 bash -c \
  "idf.py build && cd build && esptool.py --chip esp32c6 merge_bin -o ../table-tennis-esp32c6-n16.bin --flash_mode dio --flash_size 16MB @flash_args"
```
