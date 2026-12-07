#pragma once

#if defined(__has_include)
#if __has_include("tt_lang_config.h")
#include "tt_lang_config.h"
#endif
#endif

#ifndef TT_LANG_LT
#define TT_LANG_LT 0
#endif

#if TT_LANG_LT

#define TT_HTML_LANG               "lt"
#define TT_HTML_TITLE              "Stalo teniso C6 nustatymai"
#define TT_HTML_H2                 "Stalo teniso ESP32-C6 nustatymai"

#define TT_NOTICE_PERMIT_FMT       "Zigbee poravimas atidarytas 180 sek. (kanalas %u)! Palaikykite SNZB-01P mygtuką 5 sek."
#define TT_NOTICE_ZB_RESET         "Atkuriamas Zigbee tinklas ir perkraunama švariam kanalui..."
#define TT_NOTICE_SWAPPED          "1 ir 2 žaidėjų mygtukai sukeisti vietomis."
#define TT_NOTICE_BTNS_SAVED       "Mygtukų priskyrimas išsaugotas."
#define TT_NOTICE_WH_ACTIVE        "Išorinis URL aktyvuotas! Paspaudimai bus siunčiami tiesiogiai (be vietinės eilės)."
#define TT_NOTICE_WH_EMPTY         "Išorinis siuntimas pažymėtas, bet URL tuščias. Naudojamas vietinis režimas."
#define TT_NOTICE_WH_INACTIVE      "URL nustatymai išsaugoti (neaktyvūs). Naudojamas vietinis švieslentės režimas."
#define TT_NOTICE_WIFI_SAVED       "Wi-Fi išsaugotas! Perkraunama po 2 sekundžių..."

#define TT_SEC1_TITLE              "1. Zigbee mygtukai (Sonoff SNZB-01P)"
#define TT_SEC1_ZB_INFO_FMT        "Zigbee kanalas: <strong>%u</strong> | PAN ID: <code>0x%04x</code>%s"
#define TT_SEC1_PAIRING_OPEN_HTML  " | <strong style='color:#c084fc'>PORAVIMAS ATIDARYTAS</strong>"
#define TT_SEC1_BTN_PAIR           "Atidaryti Zigbee poravimą (180s)"
#define TT_SEC1_LAST_SEEN          "Paskutinis matytas / paspaustas:"
#define TT_SEC1_NONE_YET           "Dar nėra (suporuokite arba paspauskite mygtuką ir atnaujinkite)"
#define TT_SEC1_USE_P1             "Naudoti 1 žaidėjui"
#define TT_SEC1_USE_P2             "Naudoti 2 žaidėjui"
#define TT_SEC1_P1_LABEL           "1 žaidėjo mygtuko ID"
#define TT_SEC1_P2_LABEL           "2 žaidėjo mygtuko ID"
#define TT_SEC1_SAVE_BTNS          "Išsaugoti mygtukus"
#define TT_SEC1_SWAP_BTNS          "Sukeisti 1 ir 2 žaidėjus"
#define TT_SEC1_RESET_ZB           "Atkurti Zigbee tinklą (naujas švarus kanalas)"

#define TT_SEC2_TITLE              "2. Mygtukų paspaudimų paskirtis (Išorinis URL)"
#define TT_SEC2_HINT               "Pažymėkite <strong>Išorinis siuntimas aktyvuotas</strong> ir įveskite URL, kad kiekvienas paspaudimas būtų siunčiamas per HTTP(S) GET su <code>?type=1..5</code> (arba pakeičiant <code>{type}</code>), ignoruojant SSL sertifikatus, su 5 s limitu ir be vietinės eilės. Jei nepažymėta arba tuščia, paspaudimai apdorojami vietoje."
#define TT_SEC2_MODE_LABEL         "Dabartinis režimas:"
#define TT_SEC2_MODE_WEBHOOK       "Išorinis URL (aktyvus)"
#define TT_SEC2_MODE_LOCAL         "Vietinė švieslentė"
#define TT_SEC2_CHK_LABEL          "Išorinis siuntimas aktyvuotas"
#define TT_SEC2_URL_LABEL          "Išorinis URL"
#define TT_SEC2_SAVE_URL           "Išsaugoti URL nustatymus"
#define TT_SEC2_CLEAR_URL          "Išvalyti URL (naudoti vietinę švieslentę)"

#define TT_SEC3_TITLE              "Wi-Fi ir IP paieškos nustatymai"
#define TT_SEC3_HINT_1             "<strong>Išsisaugokite šią nuorodą</strong>, kad rastumėte įrenginio IP prisijungus prie Wi-Fi:"
#define TT_SEC3_HINT_2             "Arba vietiniame tinkle per mDNS:"
#define TT_SEC3_SSID1              "Wi-Fi 1 SSID (Namų)"
#define TT_SEC3_PASS1              "Wi-Fi 1 slaptažodis (palikite tuščią, jei nekeičiate)"
#define TT_SEC3_SSID2              "Wi-Fi 2 SSID (Papildomas telefono hotspot)"
#define TT_SEC3_PASS2              "Wi-Fi 2 slaptažodis (palikite tuščią, jei nekeičiate)"
#define TT_SEC3_IP_URL             "IP pranešimo URL (palikite tuščią, jei norite išjungti)"
#define TT_SEC3_SAVE_WIFI          "Išsaugoti Wi-Fi ir perkrauti"
#define TT_SEC4_TITLE              "4. Atnaujinimas per Wi-Fi (OTA)"
#define TT_SEC4_HINT               "Wi-Fi, mygtukų ir Zigbee nustatymai išliks nepakitę. Aktyvi dalis:"
#define TT_SEC4_FW_LABEL           "Programinės įrangos failas (table_tennis_c6.bin)"
#define TT_SEC4_FW_BTN             "Įkelti programinę įrangą"
#define TT_SEC4_WEB_LABEL          "Web sąsajos failas (storage.bin)"
#define TT_SEC4_WEB_BTN            "Įkelti Web sąsają"
#define TT_SEC4_SELECT_FILE        "Pasirinkite .bin failą."
#define TT_SEC4_UPLOADING          "Įkeliama..."
#define TT_SEC4_DONE_REBOOT        "Atnaujinta! Įrenginys perkraunamas..."
#define TT_SEC4_ERR                "Klaida:"
#define TT_LINK_OPEN_BOARD         "&larr; Atidaryti švieslentę"

#else

#define TT_HTML_LANG               "en"
#define TT_HTML_TITLE              "Table Tennis C6 Config"
#define TT_HTML_H2                 "Table Tennis ESP32-C6 Config"

#define TT_NOTICE_PERMIT_FMT       "Zigbee pairing open for 180 seconds (Ch %u)! Hold button on SNZB-01P for 5s now."
#define TT_NOTICE_ZB_RESET         "Resetting Zigbee network & rebooting to form on a clean channel..."
#define TT_NOTICE_SWAPPED          "Swapped Player 1 and Player 2 buttons."
#define TT_NOTICE_BTNS_SAVED       "Saved button assignment."
#define TT_NOTICE_WH_ACTIVE        "Payload URL activated! Button clicks will be sent directly (no local backlog)."
#define TT_NOTICE_WH_EMPTY         "Payload activated is checked, but URL is empty. Using local scoreboard mode."
#define TT_NOTICE_WH_INACTIVE      "Payload settings saved (inactive). Using local scoreboard mode."
#define TT_NOTICE_WIFI_SAVED       "Wi-Fi saved! Rebooting in 2 seconds..."

#define TT_SEC1_TITLE              "1. Zigbee Buttons (Sonoff SNZB-01P)"
#define TT_SEC1_ZB_INFO_FMT        "Zigbee Channel: <strong>%u</strong> | PAN ID: <code>0x%04x</code>%s"
#define TT_SEC1_PAIRING_OPEN_HTML  " | <strong style='color:#c084fc'>PAIRING OPEN</strong>"
#define TT_SEC1_BTN_PAIR           "Open Zigbee Pairing (180s)"
#define TT_SEC1_LAST_SEEN          "Last seen / pressed:"
#define TT_SEC1_NONE_YET           "None yet (pair or press a button & refresh)"
#define TT_SEC1_USE_P1             "Use as Player 1"
#define TT_SEC1_USE_P2             "Use as Player 2"
#define TT_SEC1_P1_LABEL           "Player 1 Button ID"
#define TT_SEC1_P2_LABEL           "Player 2 Button ID"
#define TT_SEC1_SAVE_BTNS          "Save Buttons"
#define TT_SEC1_SWAP_BTNS          "Swap Player 1 &amp; Player 2"
#define TT_SEC1_RESET_ZB           "Reset Zigbee Network (Re-form Clean Channel)"

#define TT_SEC2_TITLE              "2. Button Click Target (Third-Party URL)"
#define TT_SEC2_HINT               "Check <strong>Payload activated</strong> and enter a URL to forward each click via HTTP(S) GET with <code>?type=1..5</code> (or replace <code>{type}</code>), ignoring SSL certs with a 5s timeout and no local backlog. If unchecked or empty, button clicks are handled locally by the built-in scoreboard."
#define TT_SEC2_MODE_LABEL         "Current mode:"
#define TT_SEC2_MODE_WEBHOOK       "Third-Party URL (Active)"
#define TT_SEC2_MODE_LOCAL         "Local Scoreboard"
#define TT_SEC2_CHK_LABEL          "Payload activated"
#define TT_SEC2_URL_LABEL          "Third-Party URL"
#define TT_SEC2_SAVE_URL           "Save Target URL"
#define TT_SEC2_CLEAR_URL          "Clear URL (Use Local Scoreboard)"

#define TT_SEC3_TITLE              "Wi-Fi &amp; IP Discovery Settings"
#define TT_SEC3_HINT_1             "<strong>Bookmark this link</strong> to find the device IP after it connects to Wi-Fi:"
#define TT_SEC3_HINT_2             "Or offline via mDNS:"
#define TT_SEC3_SSID1              "Wi-Fi 1 SSID (Home)"
#define TT_SEC3_PASS1              "Wi-Fi 1 Password (leave blank to keep)"
#define TT_SEC3_SSID2              "Wi-Fi 2 SSID (Optional Phone Hotspot)"
#define TT_SEC3_PASS2              "Wi-Fi 2 Password (leave blank to keep)"
#define TT_SEC3_IP_URL             "IP Notify URL (leave blank to disable)"
#define TT_SEC3_SAVE_WIFI          "Save Wi-Fi &amp; Reboot"
#define TT_SEC4_TITLE              "4. OTA Update (Wi-Fi)"
#define TT_SEC4_HINT               "Wi-Fi, button, and Zigbee settings are preserved. Running slot:"
#define TT_SEC4_FW_LABEL           "Firmware binary (table_tennis_c6.bin)"
#define TT_SEC4_FW_BTN             "Upload Firmware"
#define TT_SEC4_WEB_LABEL          "Web UI image (storage.bin)"
#define TT_SEC4_WEB_BTN            "Upload Web UI"
#define TT_SEC4_SELECT_FILE        "Please select a .bin file first."
#define TT_SEC4_UPLOADING          "Uploading..."
#define TT_SEC4_DONE_REBOOT        "Update complete! Rebooting..."
#define TT_SEC4_ERR                "Error:"
#define TT_LINK_OPEN_BOARD         "&larr; Open Scoreboard"

#endif
