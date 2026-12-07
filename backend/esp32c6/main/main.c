#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <sys/stat.h>

#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/semphr.h"
#include "freertos/queue.h"
#include "freertos/event_groups.h"

#include "esp_log.h"
#include "esp_err.h"
#include "esp_system.h"
#include "esp_random.h"
#include "esp_timer.h"
#include "esp_event.h"
#include "esp_netif.h"
#include "esp_wifi.h"
#include "esp_coexist.h"
#include "esp_littlefs.h"
#include "esp_http_server.h"
#include "esp_http_client.h"
#include "mdns.h"
#include "nvs_flash.h"
#include "nvs.h"
#include "esp_ota_ops.h"
#include "esp_partition.h"
#include "driver/gpio.h"
#include "driver/rmt_tx.h"

#include "esp_zigbee_core.h"
#include "ha/esp_zigbee_ha_standard.h"
#include "zcl/esp_zigbee_zcl_common.h"
#include "zboss_api.h"
#include "tt_lang.h"

static const char *TAG = "TT_C6";

#define BOOT_BUTTON_GPIO      GPIO_NUM_9
#define STATUS_LED_GPIO       GPIO_NUM_8
#define SETUP_AP_SSID         "TableTennis-Setup"
#define ZB_ENDPOINT_ID        1
#define MAX_EVENTS            32
#define MAX_ID_LEN            32
#define TT_MAX_SSID_LEN       33
#define TT_MAX_PASS_LEN       65
#define TT_MAX_URL_LEN        256
#define TT_HASH_LEN           17
#define WEBHOOK_TIMEOUT_MS    5000
#define DEFAULT_IP_NOTIFY_URL "https://tt.qu.lt/ip.php?h={hash}&ip={ip}"

#define WIFI_CONNECTED_BIT    BIT0
#define WIFI_FAIL_BIT         BIT1

typedef struct {
    int type;
    char timestamp[32];
} tt_event_t;

static SemaphoreHandle_t s_lock = NULL;
static EventGroupHandle_t s_wifi_ev = NULL;
static QueueHandle_t s_webhook_q = NULL;
static QueueHandle_t s_ip_notify_q = NULL;

static tt_event_t s_events[MAX_EVENTS];
static int s_event_count = 0;
static uint32_t s_event_seq = 0;

static char s_p1_btn[MAX_ID_LEN] = "";
static char s_p2_btn[MAX_ID_LEN] = "";
static char s_last_btn[MAX_ID_LEN] = "";
static char s_last_action[16] = "";
static char s_last_joined_btn[MAX_ID_LEN] = "";

static char s_ssid1[TT_MAX_SSID_LEN] = "";
static char s_pass1[TT_MAX_PASS_LEN] = "";
static char s_ssid2[TT_MAX_SSID_LEN] = "";
static char s_pass2[TT_MAX_PASS_LEN] = "";
static char s_webhook_url[TT_MAX_URL_LEN] = "";
static bool s_webhook_enabled = false;
static char s_ip_hash[TT_HASH_LEN] = "";
static char s_ip_url[TT_MAX_URL_LEN] = DEFAULT_IP_NOTIFY_URL;

static bool s_setup_ap_mode = false;
static bool s_zb_started = false;
static uint8_t s_zb_channel = 0;
static uint16_t s_zb_pan_id = 0;
static int s_wifi_retries = 0;
static int s_current_ap = 1;
static esp_timer_handle_t s_wifi_reconnect_timer = NULL;
static bool s_coex_zb_boost = false;
static volatile int64_t s_coex_boost_until_us = 0;

#define MAX_ZB_DEV_CACHE 10
typedef struct {
    uint16_t short_addr;
    char ieee[MAX_ID_LEN];
} zb_dev_cache_t;
static zb_dev_cache_t s_zb_dev_cache[MAX_ZB_DEV_CACHE];

static void zb_cache_update(uint16_t short_addr, const char *ieee) {
    if (!ieee || !ieee[0]) return;
    int empty = -1;
    for (int i = 0; i < MAX_ZB_DEV_CACHE; i++) {
        if (strcmp(s_zb_dev_cache[i].ieee, ieee) == 0) {
            s_zb_dev_cache[i].short_addr = short_addr;
            return;
        }
        if (empty < 0 && s_zb_dev_cache[i].ieee[0] == '\0') {
            empty = i;
        }
    }
    int idx = (empty >= 0) ? empty : 0;
    s_zb_dev_cache[idx].short_addr = short_addr;
    strncpy(s_zb_dev_cache[idx].ieee, ieee, MAX_ID_LEN - 1);
    s_zb_dev_cache[idx].ieee[MAX_ID_LEN - 1] = '\0';
}

static bool zb_cache_lookup(uint16_t short_addr, char *out, size_t out_len) {
    for (int i = 0; i < MAX_ZB_DEV_CACHE; i++) {
        if (s_zb_dev_cache[i].ieee[0] && s_zb_dev_cache[i].short_addr == short_addr) {
            strncpy(out, s_zb_dev_cache[i].ieee, out_len - 1);
            out[out_len - 1] = '\0';
            return true;
        }
    }
    return false;
}

static void boost_zb_coex(int seconds) {
    int64_t until = esp_timer_get_time() + (int64_t)seconds * 1000000LL;
    if (until > s_coex_boost_until_us) {
        s_coex_boost_until_us = until;
    }
    s_coex_zb_boost = true;
    esp_coex_preference_set(ESP_COEX_PREFER_BT);
}

/* ---------- Status LED (WS2812 RGB on GPIO 8) ---------- */

static volatile bool s_booting = true;
static volatile bool s_wifi_connected = false;
static volatile bool s_http_busy = false;
static volatile int64_t s_pairing_until_us = 0;
static volatile int64_t s_blink_until_us = 0;

static rmt_channel_handle_t s_led_chan = NULL;
static rmt_encoder_handle_t s_led_enc = NULL;
static uint8_t s_last_r = 255, s_last_g = 255, s_last_b = 255;

static void led_set_rgb(uint8_t r, uint8_t g, uint8_t b) {
    if (!s_led_chan || !s_led_enc) return;
    if (r == s_last_r && g == s_last_g && b == s_last_b) return;
    s_last_r = r;
    s_last_g = g;
    s_last_b = b;

    /* WS2812 expects GRB byte order */
    static uint8_t grb[3];
    grb[0] = g;
    grb[1] = r;
    grb[2] = b;
    rmt_transmit_config_t tx_cfg = {
        .loop_count = 0,
    };
    if (rmt_transmit(s_led_chan, s_led_enc, grb, sizeof(grb), &tx_cfg) == ESP_OK) {
        rmt_tx_wait_all_done(s_led_chan, pdMS_TO_TICKS(50));
    }
}

static void led_init(void) {
    rmt_tx_channel_config_t chan_cfg = {
        .clk_src = RMT_CLK_SRC_DEFAULT,
        .gpio_num = STATUS_LED_GPIO,
        .mem_block_symbols = 64,
        .resolution_hz = 10 * 1000 * 1000, /* 10 MHz (0.1 us/tick) */
        .trans_queue_depth = 4,
    };
    if (rmt_new_tx_channel(&chan_cfg, &s_led_chan) != ESP_OK) {
        ESP_LOGW(TAG, "Failed to init RMT LED channel");
        return;
    }

    rmt_bytes_encoder_config_t enc_cfg = {
        .bit0 = { .level0 = 1, .duration0 = 3, .level1 = 0, .duration1 = 9 },
        .bit1 = { .level0 = 1, .duration0 = 9, .level1 = 0, .duration1 = 3 },
        .flags.msb_first = 1,
    };
    if (rmt_new_bytes_encoder(&enc_cfg, &s_led_enc) != ESP_OK) {
        ESP_LOGW(TAG, "Failed to init RMT LED encoder");
        return;
    }

    rmt_enable(s_led_chan);
    /* Indicate booting immediately: solid yellow */
    led_set_rgb(40, 30, 0);
}

static void led_trigger_click_blink(void) {
    s_blink_until_us = esp_timer_get_time() + 180000LL; /* 180 ms green blink */
}

static void led_task(void *arg) {
    while (1) {
        int64_t now = esp_timer_get_time();
        uint32_t ms = (uint32_t)(now / 1000ULL);

        if (s_coex_zb_boost && now >= s_coex_boost_until_us) {
            s_coex_zb_boost = false;
            esp_coex_preference_set(ESP_COEX_PREFER_BALANCE);
            ESP_LOGI(TAG, "Zigbee RF coexistence boost ended; restored balanced mode");
        }

        if (s_http_busy) {
            /* Sending third-party HTTP(S) request: solid green */
            led_set_rgb(0, 50, 0);
        } else if (now < s_blink_until_us) {
            /* Zigbee button click feedback: brief bright green blink */
            led_set_rgb(0, 60, 0);
        } else if (s_booting) {
            /* Booting: solid yellow */
            led_set_rgb(40, 30, 0);
        } else if (s_setup_ap_mode) {
            /* Access Point mode waiting for Wi-Fi setup: slow blinking blue (500ms) */
            if (((ms / 500) & 1) == 0) led_set_rgb(0, 0, 50);
            else led_set_rgb(0, 0, 0);
        } else if (now < s_pairing_until_us) {
            /* Zigbee pairing mode: fast blinking purple (150ms) */
            if (((ms / 150) & 1) == 0) led_set_rgb(45, 0, 45);
            else led_set_rgb(0, 0, 0);
        } else if (!s_wifi_connected) {
            /* Connecting to Wi-Fi: medium blinking cyan (250ms) */
            if (((ms / 250) & 1) == 0) led_set_rgb(0, 35, 45);
            else led_set_rgb(0, 0, 0);
        } else {
            /* Connected to Wi-Fi and waiting for button click: LED off */
            led_set_rgb(0, 0, 0);
        }

        vTaskDelay(pdMS_TO_TICKS(50));
    }
}

/* ---------- NVS Config Helpers ---------- */

static void nvs_load_str(nvs_handle_t h, const char *key, char *out, size_t max_len) {
    size_t len = max_len;
    if (nvs_get_str(h, key, out, &len) != ESP_OK) {
        out[0] = '\0';
    }
}

static void save_config(void);

static void generate_ip_hash(char *out, size_t max_len) {
    uint8_t rnd[8];
    esp_fill_random(rnd, sizeof(rnd));
    snprintf(out, max_len, "%02x%02x%02x%02x%02x%02x%02x%02x",
             rnd[0], rnd[1], rnd[2], rnd[3], rnd[4], rnd[5], rnd[6], rnd[7]);
}

static void load_config(void) {
    bool need_save = false;
    nvs_handle_t h;
    if (nvs_open("tt_cfg", NVS_READONLY, &h) == ESP_OK) {
        nvs_load_str(h, "p1_btn", s_p1_btn, sizeof(s_p1_btn));
        nvs_load_str(h, "p2_btn", s_p2_btn, sizeof(s_p2_btn));
        nvs_load_str(h, "ssid1", s_ssid1, sizeof(s_ssid1));
        nvs_load_str(h, "pass1", s_pass1, sizeof(s_pass1));
        nvs_load_str(h, "ssid2", s_ssid2, sizeof(s_ssid2));
        nvs_load_str(h, "pass2", s_pass2, sizeof(s_pass2));
        nvs_load_str(h, "webhook", s_webhook_url, sizeof(s_webhook_url));
        uint8_t wh_en = 0;
        if (nvs_get_u8(h, "webhook_en", &wh_en) == ESP_OK) {
            s_webhook_enabled = (wh_en != 0);
        } else {
            s_webhook_enabled = (s_webhook_url[0] != '\0');
        }
        nvs_load_str(h, "ip_hash", s_ip_hash, sizeof(s_ip_hash));

        size_t len = sizeof(s_ip_url);
        if (nvs_get_str(h, "ip_url", s_ip_url, &len) != ESP_OK) {
            strncpy(s_ip_url, DEFAULT_IP_NOTIFY_URL, sizeof(s_ip_url) - 1);
            s_ip_url[sizeof(s_ip_url) - 1] = '\0';
            need_save = true;
        }
        nvs_close(h);
    } else {
        strncpy(s_ip_url, DEFAULT_IP_NOTIFY_URL, sizeof(s_ip_url) - 1);
        s_ip_url[sizeof(s_ip_url) - 1] = '\0';
        need_save = true;
    }

    if (s_ip_hash[0] == '\0') {
        generate_ip_hash(s_ip_hash, sizeof(s_ip_hash));
        need_save = true;
    }
    if (need_save) {
        save_config();
    }
}

static void save_config(void) {
    nvs_handle_t h;
    if (nvs_open("tt_cfg", NVS_READWRITE, &h) != ESP_OK) {
        return;
    }
    nvs_set_str(h, "p1_btn", s_p1_btn);
    nvs_set_str(h, "p2_btn", s_p2_btn);
    nvs_set_str(h, "ssid1", s_ssid1);
    nvs_set_str(h, "pass1", s_pass1);
    nvs_set_str(h, "ssid2", s_ssid2);
    nvs_set_str(h, "pass2", s_pass2);
    nvs_set_str(h, "webhook", s_webhook_url);
    nvs_set_u8(h, "webhook_en", s_webhook_enabled ? 1 : 0);
    nvs_set_str(h, "ip_hash", s_ip_hash);
    nvs_set_str(h, "ip_url", s_ip_url);
    nvs_commit(h);
    nvs_close(h);
}

/* ---------- IP Check-in Callback & mDNS ---------- */

static void build_ip_notify_url(char *out, size_t out_len, const char *tpl,
                                const char *hash, const char *ip) {
    char tmp[TT_MAX_URL_LEN + 64];
    const char *p = tpl;
    size_t di = 0;
    bool replaced_ip = false;

    while (*p && di + 1 < sizeof(tmp)) {
        if (strncmp(p, "{hash}", 6) == 0) {
            di += snprintf(tmp + di, sizeof(tmp) - di, "%s", hash);
            p += 6;
        } else if (strncmp(p, "{ip}", 4) == 0) {
            di += snprintf(tmp + di, sizeof(tmp) - di, "%s", ip);
            p += 4;
            replaced_ip = true;
        } else {
            tmp[di++] = *p++;
        }
    }
    tmp[di] = '\0';

    if (replaced_ip) {
        snprintf(out, out_len, "%s", tmp);
    } else if (strchr(tmp, '?') != NULL) {
        snprintf(out, out_len, "%s&ip=%s", tmp, ip);
    } else {
        snprintf(out, out_len, "%s?ip=%s", tmp, ip);
    }
}

static void ip_notify_task(void *arg) {
    char ip_str[16];
    while (1) {
        if (xQueueReceive(s_ip_notify_q, ip_str, portMAX_DELAY) != pdTRUE) {
            continue;
        }

        char tpl[TT_MAX_URL_LEN] = "";
        char hash[TT_HASH_LEN] = "";
        xSemaphoreTake(s_lock, portMAX_DELAY);
        strncpy(tpl, s_ip_url, sizeof(tpl) - 1);
        strncpy(hash, s_ip_hash, sizeof(hash) - 1);
        xSemaphoreGive(s_lock);

        if (tpl[0] == '\0') {
            continue;
        }

        char full_url[TT_MAX_URL_LEN + 64];
        build_ip_notify_url(full_url, sizeof(full_url), tpl, hash, ip_str);

        esp_http_client_config_t cfg = {
            .url = full_url,
            .method = HTTP_METHOD_GET,
            .timeout_ms = WEBHOOK_TIMEOUT_MS,
            .skip_cert_common_name_check = true,
            .cert_pem = NULL,
            .crt_bundle_attach = NULL,
            .disable_auto_redirect = false,
            .max_redirection_count = 3,
        };

        esp_http_client_handle_t client = esp_http_client_init(&cfg);
        if (client) {
            int64_t start_us = esp_timer_get_time();
            esp_err_t err = esp_http_client_open(client, 0);
            if (err == ESP_OK) {
                int rem_ms = WEBHOOK_TIMEOUT_MS - (int)((esp_timer_get_time() - start_us) / 1000LL);
                if (rem_ms > 0) {
                    esp_http_client_set_timeout_ms(client, rem_ms);
                    esp_http_client_fetch_headers(client);
                    int status = esp_http_client_get_status_code(client);
                    ESP_LOGI(TAG, "IP notify GET %s -> HTTP %d", full_url, status);
                }
                esp_http_client_close(client);
            } else {
                ESP_LOGW(TAG, "IP notify failed (%s) for %s", esp_err_to_name(err), full_url);
            }
            esp_http_client_cleanup(client);
        }
    }
}

static void start_mdns(void) {
    if (mdns_init() != ESP_OK) {
        ESP_LOGW(TAG, "mDNS init failed");
        return;
    }
    mdns_hostname_set("tabletennis");
    mdns_instance_name_set("Table Tennis Scoreboard");
    mdns_service_add("Table Tennis Web", "_http", "_tcp", 80, NULL, 0);
    ESP_LOGI(TAG, "mDNS started: http://tabletennis.local/tennis/");
}

/* ---------- Third-Party Webhook Sender ---------- */

static void build_webhook_url(char *out, size_t out_len, const char *base, int ev_type) {
    const char *ph = strstr(base, "{type}");
    if (ph) {
        size_t prefix_len = (size_t)(ph - base);
        snprintf(out, out_len, "%.*s%d%s", (int)prefix_len, base, ev_type, ph + 6);
    } else if (strchr(base, '?') != NULL) {
        snprintf(out, out_len, "%s&type=%d", base, ev_type);
    } else {
        snprintf(out, out_len, "%s?type=%d", base, ev_type);
    }
}

static void webhook_task(void *arg) {
    int ev_type = 0;
    while (1) {
        if (xQueueReceive(s_webhook_q, &ev_type, portMAX_DELAY) != pdTRUE) {
            continue;
        }

        char base_url[TT_MAX_URL_LEN] = "";
        bool webhook_enabled = false;
        xSemaphoreTake(s_lock, portMAX_DELAY);
        webhook_enabled = s_webhook_enabled;
        strncpy(base_url, s_webhook_url, sizeof(base_url) - 1);
        xSemaphoreGive(s_lock);

        if (!webhook_enabled || base_url[0] == '\0') {
            continue;
        }
        if (!s_wifi_connected) {
            ESP_LOGW(TAG, "Webhook skipped (Wi-Fi not connected) for event type=%d", ev_type);
            continue;
        }

        char full_url[TT_MAX_URL_LEN + 32];
        build_webhook_url(full_url, sizeof(full_url), base_url, ev_type);

        s_http_busy = true;
        int64_t start_us = esp_timer_get_time();

        esp_http_client_config_t cfg = {
            .url = full_url,
            .method = HTTP_METHOD_GET,
            .timeout_ms = WEBHOOK_TIMEOUT_MS,
            .skip_cert_common_name_check = true,
            .cert_pem = NULL,
            .crt_bundle_attach = NULL,
            .disable_auto_redirect = false,
            .max_redirection_count = 3,
        };

        esp_http_client_handle_t client = esp_http_client_init(&cfg);
        if (client) {
            esp_err_t err = esp_http_client_open(client, 0);
            if (err == ESP_OK) {
                int elapsed_ms = (int)((esp_timer_get_time() - start_us) / 1000LL);
                int rem_ms = WEBHOOK_TIMEOUT_MS - elapsed_ms;
                if (rem_ms > 0) {
                    esp_http_client_set_timeout_ms(client, rem_ms);
                    int content_len = esp_http_client_fetch_headers(client);
                    int status = esp_http_client_get_status_code(client);

                    if (content_len > 0) {
                        char drain[256];
                        int total_read = 0;
                        while (total_read < content_len) {
                            elapsed_ms = (int)((esp_timer_get_time() - start_us) / 1000LL);
                            rem_ms = WEBHOOK_TIMEOUT_MS - elapsed_ms;
                            if (rem_ms <= 0) break;
                            esp_http_client_set_timeout_ms(client, rem_ms);
                            int r = esp_http_client_read(client, drain, sizeof(drain));
                            if (r <= 0) break;
                            total_read += r;
                        }
                    }

                    elapsed_ms = (int)((esp_timer_get_time() - start_us) / 1000LL);
                    ESP_LOGI(TAG, "Webhook GET %s -> HTTP %d (%d ms)", full_url, status, elapsed_ms);
                } else {
                    ESP_LOGW(TAG, "Webhook timed out (5s limit) after connect for %s", full_url);
                }
                esp_http_client_close(client);
            } else {
                int elapsed_ms = (int)((esp_timer_get_time() - start_us) / 1000LL);
                ESP_LOGW(TAG, "Webhook failed (%s, %d ms) for %s", esp_err_to_name(err), elapsed_ms, full_url);
            }
            esp_http_client_cleanup(client);
        }

        s_http_busy = false;
    }
}

/* ---------- Event Queue ---------- */

static void push_event(int ev_type) {
    if (!s_lock) return;
    xSemaphoreTake(s_lock, portMAX_DELAY);

    s_event_seq++;
    uint64_t ms = (uint64_t)(esp_timer_get_time() / 1000ULL);
    char ts[32];
    snprintf(ts, sizeof(ts), "0000-%012llu.%06lu",
             (unsigned long long)ms, (unsigned long)(s_event_seq % 1000000UL));

    if (ev_type == 5) {
        s_event_count = 0;
    }
    if (s_event_count < MAX_EVENTS) {
        s_events[s_event_count].type = ev_type;
        strncpy(s_events[s_event_count].timestamp, ts, sizeof(s_events[s_event_count].timestamp) - 1);
        s_events[s_event_count].timestamp[sizeof(s_events[s_event_count].timestamp) - 1] = '\0';
        s_event_count++;
    }

    xSemaphoreGive(s_lock);
    ESP_LOGI(TAG, "Queued event type=%d ts=%s", ev_type, ts);
}

static void handle_button_press(const char *btn_id, const char *action) {
    led_trigger_click_blink();

    xSemaphoreTake(s_lock, portMAX_DELAY);
    strncpy(s_last_btn, btn_id, sizeof(s_last_btn) - 1);
    s_last_btn[sizeof(s_last_btn) - 1] = '\0';
    strncpy(s_last_action, action, sizeof(s_last_action) - 1);
    s_last_action[sizeof(s_last_action) - 1] = '\0';

    bool is_p1 = (s_p1_btn[0] != '\0' && strcmp(btn_id, s_p1_btn) == 0);
    bool is_p2 = (s_p2_btn[0] != '\0' && strcmp(btn_id, s_p2_btn) == 0);
    bool has_webhook = (s_webhook_enabled && s_webhook_url[0] != '\0');
    xSemaphoreGive(s_lock);

    ESP_LOGI(TAG, "Zigbee button %s action=%s (p1=%d p2=%d webhook=%d)",
             btn_id, action, is_p1, is_p2, has_webhook);

    int ev_type = 0;
    if (is_p1) {
        if (strcmp(action, "SINGLE") == 0) ev_type = 1;
        else if (strcmp(action, "DOUBLE") == 0) ev_type = 3;
        else if (strcmp(action, "HOLD") == 0) ev_type = 5;
    } else if (is_p2) {
        if (strcmp(action, "SINGLE") == 0) ev_type = 2;
        else if (strcmp(action, "DOUBLE") == 0) ev_type = 4;
        else if (strcmp(action, "HOLD") == 0) ev_type = 5;
    }

    if (ev_type != 0) {
        if (has_webhook) {
            /* Third-party URL mode: do NOT store local backlog; drop if already busy */
            if (!s_http_busy && s_webhook_q != NULL) {
                xQueueSend(s_webhook_q, &ev_type, 0);
            }
        } else {
            push_event(ev_type);
        }
    }
}

/* ---------- Zigbee Coordinator ---------- */

static void permit_zb_join(uint8_t seconds) {
    if (!s_zb_started) return;
    /* Prioritize 802.15.4/Zigbee on the shared radio while pairing */
    boost_zb_coex(seconds);

    esp_zb_lock_acquire(portMAX_DELAY);
    esp_zb_bdb_open_network(seconds);
    esp_zb_lock_release();
    s_pairing_until_us = esp_timer_get_time() + (int64_t)seconds * 1000000LL;
    ESP_LOGI(TAG, "Zigbee permit join opened for %u seconds (ch=%u pan=0x%04x)",
             seconds, s_zb_channel, s_zb_pan_id);
}

static void close_zb_join(void) {
    if (!s_zb_started) return;
    esp_zb_lock_acquire(portMAX_DELAY);
    esp_zb_bdb_close_network();
    esp_zb_lock_release();
    s_pairing_until_us = 0;
    s_coex_boost_until_us = 0;
    ESP_LOGI(TAG, "Zigbee permit join closed manually");
}

static void zb_bind_cb(esp_zb_zdp_status_t zdo_status, void *user_ctx) {
    uint16_t short_addr = (uint16_t)(uintptr_t)user_ctx;
    if (zdo_status == ESP_ZB_ZDP_STATUS_SUCCESS) {
        ESP_LOGI(TAG, "Bound On/Off cluster (0x0006) for device 0x%04x successfully!", short_addr);
    } else {
        ESP_LOGW(TAG, "Bind On/Off cluster for 0x%04x returned status=0x%02x", short_addr, zdo_status);
    }
}

static void zb_factory_reset_timer_cb(void *arg) {
    if (s_zb_started) {
        ESP_LOGW(TAG, "Factory resetting Zigbee NVRAM to re-form on clean channel...");
        esp_zb_lock_acquire(portMAX_DELAY);
        esp_zb_factory_reset();
        esp_zb_lock_release();
    } else {
        esp_restart();
    }
}

static uint32_t pick_clean_zb_channel_mask(void) {
    wifi_ap_record_t ap_info;
    if (esp_wifi_sta_get_ap_info(&ap_info) == ESP_OK) {
        uint8_t wifi_ch = ap_info.primary;
        /* Pick a ZLL primary Zigbee channel (11 or 25) far away from the active Wi-Fi channel */
        if (wifi_ch <= 6) {
            ESP_LOGI(TAG, "Wi-Fi on ch %u -> choosing Zigbee channel 25 (non-overlapping)", wifi_ch);
            return (1UL << 25);
        } else {
            ESP_LOGI(TAG, "Wi-Fi on ch %u -> choosing Zigbee channel 11 (non-overlapping)", wifi_ch);
            return (1UL << 11);
        }
    }
    ESP_LOGI(TAG, "Wi-Fi not connected yet -> defaulting Zigbee to primary channel 25");
    return (1UL << 25);
}

static bool zb_raw_cmd_handler(uint8_t bufid) {
    zb_zcl_parsed_hdr_t *cmd_info = ZB_BUF_GET_PARAM(bufid, zb_zcl_parsed_hdr_t);
    if (!cmd_info) return false;

    if (cmd_info->cluster_id == ESP_ZB_ZCL_CLUSTER_ID_ON_OFF &&
        !cmd_info->is_common_command) {
        uint16_t short_addr = cmd_info->addr_data.common_data.source.u.short_addr;
        esp_zb_ieee_addr_t ieee = {0};
        char id_str[MAX_ID_LEN];

        if (esp_zb_ieee_address_by_short(short_addr, ieee) == ESP_OK) {
            snprintf(id_str, sizeof(id_str), "0x%02X%02X%02X%02X%02X%02X%02X%02X",
                     ieee[7], ieee[6], ieee[5], ieee[4],
                     ieee[3], ieee[2], ieee[1], ieee[0]);
            zb_cache_update(short_addr, id_str);
        } else if (!zb_cache_lookup(short_addr, id_str, sizeof(id_str))) {
            snprintf(id_str, sizeof(id_str), "0x%04X", short_addr);
        }

        /* Sonoff SNZB-01P On/Off cluster commands:
         * 0x02 = Toggle (Single press)
         * 0x01 = On     (Double press)
         * 0x00 = Off    (Long hold)
         */
        if (cmd_info->cmd_id == ESP_ZB_ZCL_CMD_ON_OFF_TOGGLE_ID) {
            handle_button_press(id_str, "SINGLE");
        } else if (cmd_info->cmd_id == ESP_ZB_ZCL_CMD_ON_OFF_ON_ID) {
            handle_button_press(id_str, "DOUBLE");
        } else if (cmd_info->cmd_id == ESP_ZB_ZCL_CMD_ON_OFF_OFF_ID) {
            handle_button_press(id_str, "HOLD");
        }
    }

    /* Return false so ZBOSS sends the default ZCL response to the button */
    return false;
}

void esp_zb_app_signal_handler(esp_zb_app_signal_t *signal_struct) {
    uint32_t *p_sg_p = signal_struct->p_app_signal;
    esp_err_t err_status = signal_struct->esp_err_status;
    esp_zb_app_signal_type_t sig_type = *p_sg_p;

    switch (sig_type) {
    case ESP_ZB_ZDO_SIGNAL_SKIP_STARTUP:
        ESP_LOGI(TAG, "Zigbee stack initialized");
        esp_zb_bdb_start_top_level_commissioning(ESP_ZB_BDB_MODE_INITIALIZATION);
        break;
    case ESP_ZB_BDB_SIGNAL_DEVICE_FIRST_START:
    case ESP_ZB_BDB_SIGNAL_DEVICE_REBOOT:
        if (err_status == ESP_OK) {
            ESP_LOGI(TAG, "Zigbee coordinator started (factory_new=%d)", esp_zb_bdb_is_factory_new());
            if (esp_zb_bdb_is_factory_new()) {
                esp_zb_bdb_start_top_level_commissioning(ESP_ZB_BDB_MODE_NETWORK_FORMATION);
            } else {
                s_zb_started = true;
                s_zb_channel = esp_zb_get_current_channel();
                s_zb_pan_id = esp_zb_get_pan_id();
                /* Prioritize Zigbee on the shared radio for 60s after reboot so orphaned
                 * sleepy buttons (SNZB-01P) rejoin cleanly on their first press. */
                boost_zb_coex(60);
                ESP_LOGI(TAG, "Zigbee network restored (PAN ID: 0x%04x, Channel: %u); 60s RF boost active",
                         s_zb_pan_id, s_zb_channel);
            }
        } else {
            ESP_LOGW(TAG, "Zigbee start failed: %s", esp_err_to_name(err_status));
        }
        break;
    case ESP_ZB_BDB_SIGNAL_FORMATION:
        if (err_status == ESP_OK) {
            s_zb_started = true;
            s_zb_channel = esp_zb_get_current_channel();
            s_zb_pan_id = esp_zb_get_pan_id();
            ESP_LOGI(TAG, "Formed Zigbee network (PAN ID: 0x%04x, Channel: %u)",
                     s_zb_pan_id, s_zb_channel);
            boost_zb_coex(180);
            esp_zb_bdb_open_network(180);
            s_pairing_until_us = esp_timer_get_time() + 180LL * 1000000LL;
        } else {
            ESP_LOGW(TAG, "Zigbee formation failed, retrying...");
            esp_zb_bdb_start_top_level_commissioning(ESP_ZB_BDB_MODE_NETWORK_FORMATION);
        }
        break;
    case ESP_ZB_ZDO_SIGNAL_DEVICE_ANNCE: {
        esp_zb_zdo_signal_device_annce_params_t *dev =
            (esp_zb_zdo_signal_device_annce_params_t *)esp_zb_app_signal_get_params(p_sg_p);
        char id_str[MAX_ID_LEN];
        snprintf(id_str, sizeof(id_str), "0x%02X%02X%02X%02X%02X%02X%02X%02X",
                 dev->ieee_addr[7], dev->ieee_addr[6], dev->ieee_addr[5], dev->ieee_addr[4],
                 dev->ieee_addr[3], dev->ieee_addr[2], dev->ieee_addr[1], dev->ieee_addr[0]);
        ESP_LOGI(TAG, "Zigbee device joined/rejoined: short=0x%04x ieee=%s", dev->device_short_addr, id_str);
        zb_cache_update(dev->device_short_addr, id_str);

        led_trigger_click_blink();
        xSemaphoreTake(s_lock, portMAX_DELAY);
        strncpy(s_last_joined_btn, id_str, sizeof(s_last_joined_btn) - 1);
        s_last_joined_btn[sizeof(s_last_joined_btn) - 1] = '\0';
        strncpy(s_last_btn, id_str, sizeof(s_last_btn) - 1);
        s_last_btn[sizeof(s_last_btn) - 1] = '\0';
        strncpy(s_last_action, "JOINED", sizeof(s_last_action) - 1);
        s_last_action[sizeof(s_last_action) - 1] = '\0';
        xSemaphoreGive(s_lock);

        /* Actively bind Sonoff SNZB-01P On/Off cluster (0x0006) -> Coordinator EP 1
         * while the sleepy end-device is awake right after Device Announce! */
        esp_zb_zdo_bind_req_param_t bind_req = {0};
        memcpy(bind_req.src_address, dev->ieee_addr, sizeof(esp_zb_ieee_addr_t));
        bind_req.src_endp = 1;
        bind_req.cluster_id = ESP_ZB_ZCL_CLUSTER_ID_ON_OFF;
        bind_req.dst_addr_mode = ESP_ZB_ZDO_BIND_DST_ADDR_MODE_64_BIT_EXTENDED;
        esp_zb_get_long_address(bind_req.dst_address_u.addr_long);
        bind_req.dst_endp = ZB_ENDPOINT_ID;
        bind_req.req_dst_addr = dev->device_short_addr;
        esp_zb_zdo_device_bind_req(&bind_req, zb_bind_cb, (void *)(uintptr_t)dev->device_short_addr);
        break;
    }
    default:
        break;
    }
}

static void zb_task(void *pvParameters) {
    esp_zb_cfg_t zb_nwk_cfg = {
        .esp_zb_role = ESP_ZB_DEVICE_TYPE_COORDINATOR,
        .install_code_policy = false,
        .nwk_cfg.zczr_cfg = {
            .max_children = 10,
        },
    };
    esp_zb_init(&zb_nwk_cfg);

    /* Endpoint 1 with On/Off Server cluster so SNZB-01P buttons send commands here */
    esp_zb_on_off_light_cfg_t ep_cfg = ESP_ZB_DEFAULT_ON_OFF_LIGHT_CONFIG();
    esp_zb_ep_list_t *ep_list = esp_zb_on_off_light_ep_create(ZB_ENDPOINT_ID, &ep_cfg);
    esp_zb_device_register(ep_list);

    esp_zb_raw_command_handler_register(zb_raw_cmd_handler);
    esp_zb_set_primary_network_channel_set(pick_clean_zb_channel_mask());

    /* Allow sleepy end-devices (Sonoff SNZB-01P) to rejoin smoothly after long power-offs */
    zb_secur_set_tc_rejoin_enabled(ZB_TRUE);
    zb_secur_set_ignore_tc_rejoin(ZB_FALSE);
    zb_set_keepalive_mode(BOTH_KEEPALIVE_METHODS);

    ESP_ERROR_CHECK(esp_zb_start(false));
    esp_zb_stack_main_loop();
}

/* ---------- URL Decode Helper ---------- */

static void url_decode(char *dst, const char *src, size_t max_len) {
    size_t di = 0;
    for (size_t si = 0; src[si] && di + 1 < max_len; si++) {
        if (src[si] == '+') {
            dst[di++] = ' ';
        } else if (src[si] == '%' && isxdigit((unsigned char)src[si + 1]) &&
                   isxdigit((unsigned char)src[si + 2])) {
            char hex[3] = { src[si + 1], src[si + 2], '\0' };
            dst[di++] = (char)strtol(hex, NULL, 16);
            si += 2;
        } else {
            dst[di++] = src[si];
        }
    }
    dst[di] = '\0';
}

static bool get_query_param(const char *query, const char *key, char *out, size_t max_len) {
    char raw[512];
    if (httpd_query_key_value(query, key, raw, sizeof(raw)) == ESP_OK) {
        url_decode(out, raw, max_len);
        return true;
    }
    return false;
}

/* ---------- HTTP Server Handlers ---------- */

static const char *mime_for_path(const char *path) {
    if (strstr(path, ".html")) return "text/html";
    if (strstr(path, ".js"))   return "application/javascript";
    if (strstr(path, ".css"))  return "text/css";
    if (strstr(path, ".ttf"))  return "font/ttf";
    if (strstr(path, ".mp3"))  return "audio/mpeg";
    if (strstr(path, ".json")) return "application/json";
    return "application/octet-stream";
}

static esp_err_t serve_littlefs_file(httpd_req_t *req, const char *rel_path) {
    char full_gz[160];
    char full_raw[160];
    snprintf(full_gz, sizeof(full_gz), "/littlefs/%s.gz", rel_path);
    snprintf(full_raw, sizeof(full_raw), "/littlefs/%s", rel_path);

    struct stat st;
    const char *path_to_open = NULL;
    bool is_gz = false;

    if (stat(full_gz, &st) == 0) {
        path_to_open = full_gz;
        is_gz = true;
    } else if (stat(full_raw, &st) == 0) {
        path_to_open = full_raw;
    } else {
        httpd_resp_send_err(req, HTTPD_404_NOT_FOUND, "File not found");
        return ESP_OK;
    }

    FILE *f = fopen(path_to_open, "rb");
    if (!f) {
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "Failed to open file");
        return ESP_OK;
    }

    httpd_resp_set_type(req, mime_for_path(rel_path));
    if (is_gz) {
        httpd_resp_set_hdr(req, "Content-Encoding", "gzip");
    }
    httpd_resp_set_hdr(req, "Cache-Control", "public, max-age=3600");

    char *buf = malloc(4096);
    if (!buf) {
        fclose(f);
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "OOM");
        return ESP_OK;
    }

    size_t n;
    while ((n = fread(buf, 1, 4096, f)) > 0) {
        if (httpd_resp_send_chunk(req, buf, n) != ESP_OK) {
            break;
        }
    }
    free(buf);
    fclose(f);
    httpd_resp_send_chunk(req, NULL, 0);
    return ESP_OK;
}

static esp_err_t events_handler(httpd_req_t *req) {
    char *json = malloc(2048);
    if (!json) {
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "OOM");
        return ESP_OK;
    }

    xSemaphoreTake(s_lock, portMAX_DELAY);
    int pos = snprintf(json, 2048, "[");
    for (int i = 0; i < s_event_count && pos < 1950; i++) {
        pos += snprintf(json + pos, 2048 - pos, "%s{\"type\":%d,\"timestamp\":\"%s\"}",
                        (i > 0 ? "," : ""), s_events[i].type, s_events[i].timestamp);
    }
    snprintf(json + pos, 2048 - pos, "]");
    s_event_count = 0;
    xSemaphoreGive(s_lock);

    httpd_resp_set_type(req, "application/json");
    httpd_resp_set_hdr(req, "Access-Control-Allow-Origin", "*");
    httpd_resp_sendstr(req, json);
    free(json);
    return ESP_OK;
}

static void reboot_timer_cb(void *arg) {
    esp_restart();
}

static esp_err_t config_handler(httpd_req_t *req) {
    char query[1024] = "";
    char notice[256] = "";
    bool should_reboot = false;
    bool should_zb_reset = false;

    if (httpd_req_get_url_query_str(req, query, sizeof(query)) == ESP_OK) {
        char val[TT_MAX_URL_LEN];
        if (get_query_param(query, "permit", val, sizeof(val))) {
            permit_zb_join(180);
            snprintf(notice, sizeof(notice), TT_NOTICE_PERMIT_FMT, s_zb_channel);
        } else if (get_query_param(query, "zb_reset", val, sizeof(val))) {
            snprintf(notice, sizeof(notice), TT_NOTICE_ZB_RESET);
            should_zb_reset = true;
        } else if (get_query_param(query, "swap", val, sizeof(val))) {
            xSemaphoreTake(s_lock, portMAX_DELAY);
            char tmp[MAX_ID_LEN];
            strncpy(tmp, s_p1_btn, sizeof(tmp));
            strncpy(s_p1_btn, s_p2_btn, sizeof(s_p1_btn));
            strncpy(s_p2_btn, tmp, sizeof(s_p2_btn));
            save_config();
            xSemaphoreGive(s_lock);
            snprintf(notice, sizeof(notice), TT_NOTICE_SWAPPED);
        } else if (get_query_param(query, "p1", val, sizeof(val)) ||
                   get_query_param(query, "p2", val, sizeof(val))) {
            xSemaphoreTake(s_lock, portMAX_DELAY);
            if (get_query_param(query, "p1", val, sizeof(val))) {
                strncpy(s_p1_btn, val, sizeof(s_p1_btn) - 1);
                s_p1_btn[sizeof(s_p1_btn) - 1] = '\0';
            }
            if (get_query_param(query, "p2", val, sizeof(val))) {
                strncpy(s_p2_btn, val, sizeof(s_p2_btn) - 1);
                s_p2_btn[sizeof(s_p2_btn) - 1] = '\0';
            }
            save_config();
            xSemaphoreGive(s_lock);
            snprintf(notice, sizeof(notice), TT_NOTICE_BTNS_SAVED);
        } else if (get_query_param(query, "webhook", val, sizeof(val))) {
            /* Trim leading/trailing whitespace */
            char *p = val;
            while (*p && isspace((unsigned char)*p)) p++;
            size_t len = strlen(p);
            while (len > 0 && isspace((unsigned char)p[len - 1])) p[--len] = '\0';

            char en_val[8] = "";
            bool webhook_en = get_query_param(query, "webhook_en", en_val, sizeof(en_val)) &&
                              (strcmp(en_val, "1") == 0 || strcmp(en_val, "on") == 0);

            xSemaphoreTake(s_lock, portMAX_DELAY);
            strncpy(s_webhook_url, p, sizeof(s_webhook_url) - 1);
            s_webhook_url[sizeof(s_webhook_url) - 1] = '\0';
            s_webhook_enabled = webhook_en;
            if (s_webhook_enabled && s_webhook_url[0] != '\0') {
                s_event_count = 0; /* Clear any local backlog */
            }
            save_config();
            xSemaphoreGive(s_lock);

            if (s_webhook_enabled && s_webhook_url[0] != '\0') {
                snprintf(notice, sizeof(notice), TT_NOTICE_WH_ACTIVE);
            } else if (s_webhook_enabled && s_webhook_url[0] == '\0') {
                snprintf(notice, sizeof(notice), TT_NOTICE_WH_EMPTY);
            } else {
                snprintf(notice, sizeof(notice), TT_NOTICE_WH_INACTIVE);
            }
        } else if (get_query_param(query, "ssid1", val, sizeof(val))) {
            xSemaphoreTake(s_lock, portMAX_DELAY);
            strncpy(s_ssid1, val, sizeof(s_ssid1) - 1);
            s_ssid1[sizeof(s_ssid1) - 1] = '\0';
            if (get_query_param(query, "pass1", val, sizeof(val)) && val[0] != '\0') {
                strncpy(s_pass1, val, sizeof(s_pass1) - 1);
                s_pass1[sizeof(s_pass1) - 1] = '\0';
            }
            if (get_query_param(query, "ssid2", val, sizeof(val))) {
                strncpy(s_ssid2, val, sizeof(s_ssid2) - 1);
                s_ssid2[sizeof(s_ssid2) - 1] = '\0';
            }
            if (get_query_param(query, "pass2", val, sizeof(val)) && val[0] != '\0') {
                strncpy(s_pass2, val, sizeof(s_pass2) - 1);
                s_pass2[sizeof(s_pass2) - 1] = '\0';
            }
            if (get_query_param(query, "ip_url", val, sizeof(val))) {
                char *p = val;
                while (*p && isspace((unsigned char)*p)) p++;
                size_t len = strlen(p);
                while (len > 0 && isspace((unsigned char)p[len - 1])) p[--len] = '\0';
                strncpy(s_ip_url, p, sizeof(s_ip_url) - 1);
                s_ip_url[sizeof(s_ip_url) - 1] = '\0';
            }
            save_config();
            xSemaphoreGive(s_lock);
            snprintf(notice, sizeof(notice), TT_NOTICE_WIFI_SAVED);
            should_reboot = true;
        }
    }

    const size_t html_cap = 12288;
    char *html = malloc(html_cap);
    if (!html) {
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "OOM");
        return ESP_OK;
    }

    xSemaphoreTake(s_lock, portMAX_DELAY);
    int n = 0;
    n += snprintf(html + n, html_cap - n,
        "<!doctype html><html lang='" TT_HTML_LANG "'><head><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
        "<title>" TT_HTML_TITLE "</title>"
        "<style>body{font-family:sans-serif;max-width:520px;margin:20px auto;padding:0 16px;background:#1f2937;color:#fff}"
        "input,button{width:100%%;padding:10px;margin:6px 0 12px;font-size:16px;box-sizing:border-box}"
        "input[type='checkbox']{width:auto;margin:0 8px 0 0;transform:scale(1.2)}"
        ".chk{display:flex;align-items:center;margin:4px 0 12px;cursor:pointer}"
        "button{cursor:pointer;font-weight:bold;background:#10b981;color:#000;border:none}"
        "button.sec-btn{background:#6b7280;color:#fff}"
        ".sec{background:#374151;padding:14px;margin-bottom:14px;border-radius:6px}"
        ".note{background:#065f46;padding:10px;margin-bottom:14px;border-radius:6px}"
        ".hint{font-size:13px;color:#d1d5db;margin:0 0 10px}"
        ".row{display:flex;gap:8px}a{color:#93c5fd}</style></head><body>"
        "<h2>" TT_HTML_H2 "</h2>");

    if (notice[0]) {
        n += snprintf(html + n, html_cap - n, "<div class='note'>%s</div>", notice);
    }

    if (!s_setup_ap_mode) {
        int64_t rem_s = (s_pairing_until_us - esp_timer_get_time()) / 1000000LL;
        if (rem_s < 0) rem_s = 0;
        n += snprintf(html + n, html_cap - n,
            "<div class='sec'><h3>" TT_SEC1_TITLE "</h3>"
            "<p class='hint'>" TT_SEC1_ZB_INFO_FMT "</p>"
            "<form method='get' action='/tennis/config'><input type='hidden' name='permit' value='1'>"
            "<button type='submit'>" TT_SEC1_BTN_PAIR "</button></form>"
            "<p><strong>" TT_SEC1_LAST_SEEN "</strong> <code>%s</code> %s</p>",
            s_zb_channel, s_zb_pan_id,
            rem_s > 0 ? TT_SEC1_PAIRING_OPEN_HTML : "",
            s_last_btn[0] ? s_last_btn : TT_SEC1_NONE_YET,
            s_last_action);

        if (s_last_btn[0]) {
            n += snprintf(html + n, html_cap - n,
                "<div class='row'>"
                "<form method='get' action='/tennis/config' style='flex:1'><input type='hidden' name='p1' value='%s'><button type='submit'>" TT_SEC1_USE_P1 "</button></form>"
                "<form method='get' action='/tennis/config' style='flex:1'><input type='hidden' name='p2' value='%s'><button type='submit'>" TT_SEC1_USE_P2 "</button></form>"
                "</div>", s_last_btn, s_last_btn);
        }

        n += snprintf(html + n, html_cap - n,
            "<form method='get' action='/tennis/config'>"
            "<label>" TT_SEC1_P1_LABEL "</label><input name='p1' value='%s'>"
            "<label>" TT_SEC1_P2_LABEL "</label><input name='p2' value='%s'>"
            "<button type='submit'>" TT_SEC1_SAVE_BTNS "</button></form>"
            "<form method='get' action='/tennis/config'><input type='hidden' name='swap' value='1'>"
            "<button type='submit'>" TT_SEC1_SWAP_BTNS "</button></form>"
            "<form method='get' action='/tennis/config'><input type='hidden' name='zb_reset' value='1'>"
            "<button type='submit' class='sec-btn'>" TT_SEC1_RESET_ZB "</button></form></div>",
            s_p1_btn, s_p2_btn);

        n += snprintf(html + n, html_cap - n,
            "<div class='sec'><h3>" TT_SEC2_TITLE "</h3>"
            "<p class='hint'>" TT_SEC2_HINT "</p>"
            "<p><strong>" TT_SEC2_MODE_LABEL "</strong> %s</p>"
            "<form method='get' action='/tennis/config'>"
            "<label class='chk'><input type='checkbox' name='webhook_en' value='1'%s> " TT_SEC2_CHK_LABEL "</label>"
            "<label>" TT_SEC2_URL_LABEL "</label>"
            "<input type='text' name='webhook' value='%s' placeholder='https://example.com/payload.php'>"
            "<button type='submit'>" TT_SEC2_SAVE_URL "</button></form>",
            (s_webhook_enabled && s_webhook_url[0]) ? TT_SEC2_MODE_WEBHOOK : TT_SEC2_MODE_LOCAL,
            s_webhook_enabled ? " checked" : "",
            s_webhook_url);

        if (s_webhook_url[0]) {
            n += snprintf(html + n, html_cap - n,
                "<form method='get' action='/tennis/config'><input type='hidden' name='webhook' value=''>"
                "<button type='submit' class='sec-btn'>" TT_SEC2_CLEAR_URL "</button></form>");
        }
        n += snprintf(html + n, html_cap - n, "</div>");
    }

    n += snprintf(html + n, html_cap - n,
        "<div class='sec'><h3>%s" TT_SEC3_TITLE "</h3>"
        "<p class='hint'>" TT_SEC3_HINT_1 "<br>"
        "<code>https://tt.qu.lt/ip.php?h=%s</code><br>"
        TT_SEC3_HINT_2 " <code>http://tabletennis.local/tennis/</code></p>"
        "<form method='get' action='/tennis/config'>"
        "<label>" TT_SEC3_SSID1 "</label><input name='ssid1' value='%s' required>"
        "<label>" TT_SEC3_PASS1 "</label><input type='password' name='pass1'>"
        "<label>" TT_SEC3_SSID2 "</label><input name='ssid2' value='%s'>"
        "<label>" TT_SEC3_PASS2 "</label><input type='password' name='pass2'>"
        "<label>" TT_SEC3_IP_URL "</label>"
        "<input type='text' name='ip_url' value='%s' placeholder='https://tt.qu.lt/ip.php?h={hash}&amp;ip={ip}'>"
        "<button type='submit'>" TT_SEC3_SAVE_WIFI "</button></form></div>",
        s_setup_ap_mode ? "" : "3. ", s_ip_hash, s_ssid1, s_ssid2, s_ip_url);

    if (!s_setup_ap_mode) {
        const esp_partition_t *running = esp_ota_get_running_partition();
        n += snprintf(html + n, html_cap - n,
            "<div class='sec'><h3>" TT_SEC4_TITLE "</h3>"
            "<p class='hint'>" TT_SEC4_HINT " <code>%s</code></p>"
            "<label>" TT_SEC4_FW_LABEL "</label>"
            "<input type='file' id='fw_file' accept='.bin'>"
            "<button type='button' onclick=\"doOta('/tennis/ota','fw_file','fw_st')\">" TT_SEC4_FW_BTN "</button>"
            "<p id='fw_st' class='hint'></p>"
            "<label>" TT_SEC4_WEB_LABEL "</label>"
            "<input type='file' id='web_file' accept='.bin'>"
            "<button type='button' class='sec-btn' onclick=\"doOta('/tennis/ota_web','web_file','web_st')\">" TT_SEC4_WEB_BTN "</button>"
            "<p id='web_st' class='hint'></p>"
            "<script>"
            "function doOta(url,fid,sid){"
            "var f=document.getElementById(fid).files[0],s=document.getElementById(sid);"
            "if(!f){s.textContent='" TT_SEC4_SELECT_FILE "';return;}"
            "var x=new XMLHttpRequest();"
            "x.open('POST',url,true);"
            "x.upload.onprogress=function(e){if(e.lengthComputable){s.textContent='" TT_SEC4_UPLOADING " '+Math.round(e.loaded*100/e.total)+'%%';}};"
            "x.onload=function(){s.textContent=(x.status===200)?'" TT_SEC4_DONE_REBOOT "':('" TT_SEC4_ERR " '+x.responseText);};"
            "x.onerror=function(){s.textContent='" TT_SEC4_ERR " network';};"
            "s.textContent='" TT_SEC4_UPLOADING " 0%%';x.send(f);"
            "}</script></div>"
            "<p><a href='/tennis/'>" TT_LINK_OPEN_BOARD "</a></p>",
            running ? running->label : "unknown");
    }
    n += snprintf(html + n, html_cap - n, "</body></html>");
    xSemaphoreGive(s_lock);

    httpd_resp_set_type(req, "text/html");
    httpd_resp_sendstr(req, html);
    free(html);

    if (should_zb_reset) {
        esp_timer_handle_t t;
        const esp_timer_create_args_t targs = { .callback = zb_factory_reset_timer_cb, .name = "zb_reset" };
        if (esp_timer_create(&targs, &t) == ESP_OK) {
            esp_timer_start_once(t, 1500000);
        }
    } else if (should_reboot) {
        esp_timer_handle_t t;
        const esp_timer_create_args_t targs = { .callback = reboot_timer_cb, .name = "reboot" };
        if (esp_timer_create(&targs, &t) == ESP_OK) {
            esp_timer_start_once(t, 2000000);
        }
    }
    return ESP_OK;
}

static esp_err_t root_handler(httpd_req_t *req) {
    if (s_setup_ap_mode) {
        return config_handler(req);
    }
    httpd_resp_set_status(req, "302 Found");
    httpd_resp_set_hdr(req, "Location", "/tennis/");
    httpd_resp_send(req, NULL, 0);
    return ESP_OK;
}

static esp_err_t tennis_wildcard_handler(httpd_req_t *req) {
    const char *uri = req->uri;
    /* Strip query string if any */
    char clean[128];
    strncpy(clean, uri, sizeof(clean) - 1);
    clean[sizeof(clean) - 1] = '\0';
    char *q = strchr(clean, '?');
    if (q) *q = '\0';

    if (strcmp(clean, "/tennis") == 0 || strcmp(clean, "/tennis/") == 0) {
        return serve_littlefs_file(req, "index.html");
    }
    if (strncmp(clean, "/tennis/", 8) == 0) {
        return serve_littlefs_file(req, clean + 8);
    }
    httpd_resp_send_err(req, HTTPD_404_NOT_FOUND, "Not found");
    return ESP_OK;
}

static esp_err_t ota_firmware_handler(httpd_req_t *req) {
    if (req->content_len <= 0) {
        httpd_resp_send_err(req, HTTPD_400_BAD_REQUEST, "Empty firmware file");
        return ESP_OK;
    }

    const esp_partition_t *update_part = esp_ota_get_next_update_partition(NULL);
    if (!update_part) {
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "No OTA partition");
        return ESP_OK;
    }
    if ((size_t)req->content_len > update_part->size) {
        httpd_resp_send_err(req, HTTPD_400_BAD_REQUEST, "Firmware too large");
        return ESP_OK;
    }

    ESP_LOGI(TAG, "Starting Firmware OTA (%d bytes) -> %s", req->content_len, update_part->label);
    esp_ota_handle_t ota_handle = 0;
    esp_err_t err = esp_ota_begin(update_part, OTA_WITH_SEQUENTIAL_WRITES, &ota_handle);
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "esp_ota_begin failed: %s", esp_err_to_name(err));
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "OTA begin failed");
        return ESP_OK;
    }

    char *buf = malloc(4096);
    if (!buf) {
        esp_ota_abort(ota_handle);
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "OOM");
        return ESP_OK;
    }

    int remaining = req->content_len;
    while (remaining > 0) {
        int to_read = remaining > 4096 ? 4096 : remaining;
        int r = httpd_req_recv(req, buf, to_read);
        if (r == HTTPD_SOCK_ERR_TIMEOUT) {
            continue;
        }
        if (r <= 0) {
            free(buf);
            esp_ota_abort(ota_handle);
            httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "Receive error");
            return ESP_OK;
        }
        err = esp_ota_write(ota_handle, buf, r);
        if (err != ESP_OK) {
            free(buf);
            esp_ota_abort(ota_handle);
            ESP_LOGE(TAG, "esp_ota_write failed: %s", esp_err_to_name(err));
            httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "OTA write failed");
            return ESP_OK;
        }
        remaining -= r;
    }
    free(buf);

    err = esp_ota_end(ota_handle);
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "esp_ota_end failed: %s", esp_err_to_name(err));
        httpd_resp_send_err(req, HTTPD_400_BAD_REQUEST, "Invalid firmware image");
        return ESP_OK;
    }

    err = esp_ota_set_boot_partition(update_part);
    if (err != ESP_OK) {
        ESP_LOGE(TAG, "esp_ota_set_boot_partition failed: %s", esp_err_to_name(err));
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "Set boot partition failed");
        return ESP_OK;
    }

    ESP_LOGI(TAG, "Firmware OTA successful! Rebooting to %s...", update_part->label);
    httpd_resp_sendstr(req, "OK");

    esp_timer_handle_t t;
    const esp_timer_create_args_t targs = { .callback = reboot_timer_cb, .name = "ota_reboot" };
    if (esp_timer_create(&targs, &t) == ESP_OK) {
        esp_timer_start_once(t, 1500000);
    }
    return ESP_OK;
}

static esp_err_t ota_web_handler(httpd_req_t *req) {
    if (req->content_len <= 0) {
        httpd_resp_send_err(req, HTTPD_400_BAD_REQUEST, "Empty LittleFS image");
        return ESP_OK;
    }

    const esp_partition_t *part = esp_partition_find_first(
        ESP_PARTITION_TYPE_DATA, ESP_PARTITION_SUBTYPE_ANY, "storage");
    if (!part) {
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "No storage partition");
        return ESP_OK;
    }
    if ((size_t)req->content_len > part->size) {
        httpd_resp_send_err(req, HTTPD_400_BAD_REQUEST, "Web UI image too large");
        return ESP_OK;
    }

    ESP_LOGI(TAG, "Starting Web UI OTA (%d bytes) -> storage", req->content_len);
    esp_vfs_littlefs_unregister("storage");

    char *buf = malloc(4096);
    if (!buf) {
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "OOM");
        return ESP_OK;
    }

    size_t offset = 0;
    size_t erased_up_to = 0;
    int remaining = req->content_len;
    while (remaining > 0) {
        int to_read = remaining > 4096 ? 4096 : remaining;
        int r = httpd_req_recv(req, buf, to_read);
        if (r == HTTPD_SOCK_ERR_TIMEOUT) {
            continue;
        }
        if (r <= 0) {
            free(buf);
            httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "Receive error");
            return ESP_OK;
        }
        while (offset + (size_t)r > erased_up_to) {
            esp_err_t e = esp_partition_erase_range(part, erased_up_to, 4096);
            if (e != ESP_OK) {
                free(buf);
                httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "Erase failed");
                return ESP_OK;
            }
            erased_up_to += 4096;
        }
        esp_err_t w = esp_partition_write(part, offset, buf, r);
        if (w != ESP_OK) {
            free(buf);
            httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "Write failed");
            return ESP_OK;
        }
        offset += (size_t)r;
        remaining -= r;
    }
    free(buf);

    ESP_LOGI(TAG, "Web UI OTA successful (%u bytes)! Rebooting...", (unsigned)offset);
    httpd_resp_sendstr(req, "OK");

    esp_timer_handle_t t;
    const esp_timer_create_args_t targs = { .callback = reboot_timer_cb, .name = "ota_web_reboot" };
    if (esp_timer_create(&targs, &t) == ESP_OK) {
        esp_timer_start_once(t, 1500000);
    }
    return ESP_OK;
}

static void start_http_server(void) {
    httpd_config_t config = HTTPD_DEFAULT_CONFIG();
    config.uri_match_fn = httpd_uri_match_wildcard;
    config.max_uri_handlers = 12;
    config.stack_size = 8192;
    config.recv_wait_timeout = 15;
    config.lru_purge_enable = true;

    httpd_handle_t server = NULL;
    ESP_ERROR_CHECK(httpd_start(&server, &config));

    const httpd_uri_t u_root    = { .uri = "/",               .method = HTTP_GET,  .handler = root_handler };
    const httpd_uri_t u_events  = { .uri = "/tennis/events",  .method = HTTP_GET,  .handler = events_handler };
    const httpd_uri_t u_config  = { .uri = "/tennis/config",  .method = HTTP_GET,  .handler = config_handler };
    const httpd_uri_t u_ota     = { .uri = "/tennis/ota",     .method = HTTP_POST, .handler = ota_firmware_handler };
    const httpd_uri_t u_ota_web = { .uri = "/tennis/ota_web", .method = HTTP_POST, .handler = ota_web_handler };
    const httpd_uri_t u_tennis  = { .uri = "/tennis",         .method = HTTP_GET,  .handler = tennis_wildcard_handler };
    const httpd_uri_t u_assets  = { .uri = "/tennis/*",       .method = HTTP_GET,  .handler = tennis_wildcard_handler };

    httpd_register_uri_handler(server, &u_root);
    httpd_register_uri_handler(server, &u_events);
    httpd_register_uri_handler(server, &u_config);
    httpd_register_uri_handler(server, &u_ota);
    httpd_register_uri_handler(server, &u_ota_web);
    httpd_register_uri_handler(server, &u_tennis);
    httpd_register_uri_handler(server, &u_assets);
}

/* ---------- Wi-Fi Setup ---------- */

static void wifi_connect_ap(int ap_num) {
    wifi_config_t wc = {0};
    const char *ssid = (ap_num == 2 && s_ssid2[0]) ? s_ssid2 : s_ssid1;
    const char *pass = (ap_num == 2 && s_ssid2[0]) ? s_pass2 : s_pass1;
    strncpy((char *)wc.sta.ssid, ssid, sizeof(wc.sta.ssid) - 1);
    strncpy((char *)wc.sta.password, pass, sizeof(wc.sta.password) - 1);
    wc.sta.scan_method = WIFI_FAST_SCAN;
    wc.sta.sort_method = WIFI_CONNECT_AP_BY_SIGNAL;
    ESP_LOGI(TAG, "Connecting to Wi-Fi AP%d: %s", ap_num, ssid);
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA, &wc));
    esp_wifi_connect();
}

static void wifi_reconnect_timer_cb(void *arg) {
    if (!s_wifi_connected && !s_setup_ap_mode) {
        wifi_connect_ap(s_current_ap);
    }
}

static void wifi_event_handler(void *arg, esp_event_base_t base, int32_t id, void *data) {
    if (base == WIFI_EVENT && id == WIFI_EVENT_STA_START) {
        s_wifi_connected = false;
        wifi_connect_ap(s_current_ap);
    } else if (base == WIFI_EVENT && id == WIFI_EVENT_STA_DISCONNECTED) {
        s_wifi_connected = false;
        s_wifi_retries++;
        if (s_wifi_retries >= 2 && s_ssid2[0]) {
            s_wifi_retries = 0;
            s_current_ap = (s_current_ap == 1) ? 2 : 1;
        }
        /* Brief delay before reconnect so Wi-Fi scan bursts don't starve Zigbee on the shared radio */
        if (s_wifi_reconnect_timer) {
            esp_timer_stop(s_wifi_reconnect_timer);
            esp_timer_start_once(s_wifi_reconnect_timer, 1500000);
        } else {
            wifi_connect_ap(s_current_ap);
        }
    } else if (base == IP_EVENT && id == IP_EVENT_STA_GOT_IP) {
        ip_event_got_ip_t *ev = (ip_event_got_ip_t *)data;
        char ip_str[16];
        snprintf(ip_str, sizeof(ip_str), IPSTR, IP2STR(&ev->ip_info.ip));
        ESP_LOGI(TAG, "Connected! Open http://%s/tennis/ or http://tabletennis.local/tennis/", ip_str);
        s_wifi_retries = 0;
        s_wifi_connected = true;
        if (s_wifi_reconnect_timer) {
            esp_timer_stop(s_wifi_reconnect_timer);
        }
        xEventGroupSetBits(s_wifi_ev, WIFI_CONNECTED_BIT);
        if (s_ip_notify_q) {
            xQueueOverwrite(s_ip_notify_q, ip_str);
        }
    }
}

static void start_setup_ap(void) {
    s_setup_ap_mode = true;
    esp_netif_create_default_wifi_ap();
    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&cfg));

    wifi_config_t ap_cfg = {
        .ap = {
            .ssid = SETUP_AP_SSID,
            .ssid_len = strlen(SETUP_AP_SSID),
            .password = "",
            .max_connection = 4,
            .authmode = WIFI_AUTH_OPEN,
            .channel = 1,
        },
    };
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_AP));
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_AP, &ap_cfg));
    ESP_ERROR_CHECK(esp_wifi_start());
    ESP_LOGI(TAG, "Setup AP started (open/no password): SSID=%s (open http://192.168.4.1/)",
             SETUP_AP_SSID);
}

static void start_wifi_sta(void) {
    s_wifi_ev = xEventGroupCreate();
    const esp_timer_create_args_t rc_args = {
        .callback = wifi_reconnect_timer_cb,
        .name = "wifi_rc",
    };
    esp_timer_create(&rc_args, &s_wifi_reconnect_timer);

    esp_netif_create_default_wifi_sta();
    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&cfg));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(WIFI_EVENT, ESP_EVENT_ANY_ID, &wifi_event_handler, NULL, NULL));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(IP_EVENT, IP_EVENT_STA_GOT_IP, &wifi_event_handler, NULL, NULL));
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
    ESP_ERROR_CHECK(esp_wifi_set_ps(WIFI_PS_MIN_MODEM));
    ESP_ERROR_CHECK(esp_wifi_start());
}

/* ---------- Boot Button Monitor (short=Zigbee pair, 3s hold=reset Wi-Fi) ---------- */

static void boot_btn_task(void *arg) {
    gpio_config_t io = {
        .pin_bit_mask = (1ULL << BOOT_BUTTON_GPIO),
        .mode = GPIO_MODE_INPUT,
        .pull_up_en = GPIO_PULLUP_ENABLE,
    };
    gpio_config(&io);

    while (1) {
        if (gpio_get_level(BOOT_BUTTON_GPIO) == 0) {
            int held_ms = 0;
            while (gpio_get_level(BOOT_BUTTON_GPIO) == 0 && held_ms < 3500) {
                vTaskDelay(pdMS_TO_TICKS(50));
                held_ms += 50;
            }
            if (held_ms >= 3000) {
                ESP_LOGW(TAG, "BOOT held 3s: clearing Wi-Fi & rebooting to Setup AP");
                s_ssid1[0] = '\0';
                s_ssid2[0] = '\0';
                save_config();
                esp_restart();
            } else if (held_ms >= 100 && !s_setup_ap_mode) {
                if (esp_timer_get_time() < s_pairing_until_us) {
                    close_zb_join();
                } else {
                    permit_zb_join(180);
                }
            }
        }
        vTaskDelay(pdMS_TO_TICKS(100));
    }
}

void app_main(void) {
    /* Initialize onboard RGB LED immediately to indicate booting (solid yellow) */
    led_init();
    xTaskCreate(led_task, "status_led", 4096, NULL, 2, NULL);

    esp_err_t ret = nvs_flash_init();
    if (ret == ESP_ERR_NVS_NO_FREE_PAGES || ret == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        ret = nvs_flash_init();
    }
    ESP_ERROR_CHECK(ret);

    s_lock = xSemaphoreCreateMutex();
    s_webhook_q = xQueueCreate(1, sizeof(int));
    s_ip_notify_q = xQueueCreate(1, 16);
    load_config();

    /* Mount LittleFS containing /tennis/ web files */
    esp_vfs_littlefs_conf_t lfs_conf = {
        .base_path = "/littlefs",
        .partition_label = "storage",
        .format_if_mount_failed = false,
        .dont_mount = false,
    };
    if (esp_vfs_littlefs_register(&lfs_conf) != ESP_OK) {
        ESP_LOGE(TAG, "Failed to mount LittleFS");
    }

    ESP_ERROR_CHECK(esp_netif_init());
    ESP_ERROR_CHECK(esp_event_loop_create_default());

    if (s_ssid1[0] == '\0') {
        /* First boot: Wi-Fi Setup AP ONLY (no Zigbee) for rock-solid setup */
        start_setup_ap();
        start_http_server();
        s_booting = false;
        return;
    }

    /* Normal mode: connect Wi-Fi FIRST so it gets 100% of the shared radio during
     * initial association & DHCP (and so Zigbee can pick a non-overlapping channel). */
    ESP_ERROR_CHECK(esp_coex_wifi_i154_enable());
    xTaskCreate(ip_notify_task, "ip_notify", 6144, NULL, 3, NULL);
    start_wifi_sta();
    start_http_server();
    start_mdns();
    s_booting = false;
    /* Confirm OTA image is healthy so bootloader cancels automatic rollback */
    esp_ota_mark_app_valid_cancel_rollback();

    xTaskCreate(webhook_task, "webhook", 8192, NULL, 4, NULL);
    xTaskCreate(boot_btn_task, "boot_btn", 3072, NULL, 3, NULL);

    /* Wait up to 4s for Wi-Fi to associate before starting Zigbee radio */
    EventBits_t bits = xEventGroupWaitBits(
        s_wifi_ev, WIFI_CONNECTED_BIT, pdFALSE, pdTRUE, pdMS_TO_TICKS(4000));
    if (bits & WIFI_CONNECTED_BIT) {
        ESP_LOGI(TAG, "Wi-Fi connected quickly; starting Zigbee Coordinator now");
    } else {
        ESP_LOGW(TAG, "Wi-Fi still connecting after 4s; starting Zigbee Coordinator anyway");
    }

    esp_zb_platform_config_t zb_plat = {
        .radio_config = { .radio_mode = ZB_RADIO_MODE_NATIVE },
        .host_config = { .host_connection_mode = ZB_HOST_CONNECTION_MODE_NONE },
    };
    ESP_ERROR_CHECK(esp_zb_platform_config(&zb_plat));
    xTaskCreate(zb_task, "zb_main", 6144, NULL, 5, NULL);
}
