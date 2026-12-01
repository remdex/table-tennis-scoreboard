#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <ctype.h>
#include <sys/stat.h>

#include "freertos/FreeRTOS.h"
#include "freertos/task.h"
#include "freertos/semphr.h"
#include "freertos/event_groups.h"

#include "esp_log.h"
#include "esp_err.h"
#include "esp_system.h"
#include "esp_timer.h"
#include "esp_event.h"
#include "esp_netif.h"
#include "esp_wifi.h"
#include "esp_coexist.h"
#include "esp_littlefs.h"
#include "esp_http_server.h"
#include "nvs_flash.h"
#include "nvs.h"
#include "driver/gpio.h"

#include "esp_zigbee_core.h"
#include "ha/esp_zigbee_ha_standard.h"
#include "zcl/esp_zigbee_zcl_common.h"
#include "zboss_api.h"

static const char *TAG = "TT_C6";

#define BOOT_BUTTON_GPIO      GPIO_NUM_9
#define SETUP_AP_SSID         "TableTennis-Setup"
#define SETUP_AP_PASS         "tennis1234"
#define ZB_ENDPOINT_ID        1
#define MAX_EVENTS            32
#define MAX_ID_LEN            32
#define TT_MAX_SSID_LEN       33
#define TT_MAX_PASS_LEN       65

#define WIFI_CONNECTED_BIT    BIT0
#define WIFI_FAIL_BIT         BIT1

typedef struct {
    int type;
    char timestamp[32];
} tt_event_t;

static SemaphoreHandle_t s_lock = NULL;
static EventGroupHandle_t s_wifi_ev = NULL;

static tt_event_t s_events[MAX_EVENTS];
static int s_event_count = 0;
static uint32_t s_event_seq = 0;

static char s_p1_btn[MAX_ID_LEN] = "";
static char s_p2_btn[MAX_ID_LEN] = "";
static char s_last_btn[MAX_ID_LEN] = "";
static char s_last_action[16] = "";

static char s_ssid1[TT_MAX_SSID_LEN] = "";
static char s_pass1[TT_MAX_PASS_LEN] = "";
static char s_ssid2[TT_MAX_SSID_LEN] = "";
static char s_pass2[TT_MAX_PASS_LEN] = "";

static bool s_setup_ap_mode = false;
static bool s_zb_started = false;
static int s_wifi_retries = 0;
static int s_current_ap = 1;

/* ---------- NVS Config Helpers ---------- */

static void nvs_load_str(nvs_handle_t h, const char *key, char *out, size_t max_len) {
    size_t len = max_len;
    if (nvs_get_str(h, key, out, &len) != ESP_OK) {
        out[0] = '\0';
    }
}

static void load_config(void) {
    nvs_handle_t h;
    if (nvs_open("tt_cfg", NVS_READONLY, &h) != ESP_OK) {
        return;
    }
    nvs_load_str(h, "p1_btn", s_p1_btn, sizeof(s_p1_btn));
    nvs_load_str(h, "p2_btn", s_p2_btn, sizeof(s_p2_btn));
    nvs_load_str(h, "ssid1", s_ssid1, sizeof(s_ssid1));
    nvs_load_str(h, "pass1", s_pass1, sizeof(s_pass1));
    nvs_load_str(h, "ssid2", s_ssid2, sizeof(s_ssid2));
    nvs_load_str(h, "pass2", s_pass2, sizeof(s_pass2));
    nvs_close(h);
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
    nvs_commit(h);
    nvs_close(h);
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
    xSemaphoreTake(s_lock, portMAX_DELAY);
    strncpy(s_last_btn, btn_id, sizeof(s_last_btn) - 1);
    s_last_btn[sizeof(s_last_btn) - 1] = '\0';
    strncpy(s_last_action, action, sizeof(s_last_action) - 1);
    s_last_action[sizeof(s_last_action) - 1] = '\0';

    bool is_p1 = (s_p1_btn[0] != '\0' && strcmp(btn_id, s_p1_btn) == 0);
    bool is_p2 = (s_p2_btn[0] != '\0' && strcmp(btn_id, s_p2_btn) == 0);
    xSemaphoreGive(s_lock);

    ESP_LOGI(TAG, "Zigbee button %s action=%s (p1=%d p2=%d)", btn_id, action, is_p1, is_p2);

    if (is_p1) {
        if (strcmp(action, "SINGLE") == 0) push_event(1);
        else if (strcmp(action, "DOUBLE") == 0) push_event(3);
        else if (strcmp(action, "HOLD") == 0) push_event(5);
    } else if (is_p2) {
        if (strcmp(action, "SINGLE") == 0) push_event(2);
        else if (strcmp(action, "DOUBLE") == 0) push_event(4);
        else if (strcmp(action, "HOLD") == 0) push_event(5);
    }
}

/* ---------- Zigbee Coordinator ---------- */

static void permit_zb_join(uint8_t seconds) {
    if (!s_zb_started) return;
    esp_zb_lock_acquire(portMAX_DELAY);
    esp_zb_bdb_open_network(seconds);
    esp_zb_lock_release();
    ESP_LOGI(TAG, "Zigbee permit join opened for %u seconds", seconds);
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
        } else {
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
                ESP_LOGI(TAG, "Zigbee network restored (PAN ID: 0x%04x, Channel: %d)",
                         esp_zb_get_pan_id(), esp_zb_get_current_channel());
            }
        } else {
            ESP_LOGW(TAG, "Zigbee start failed: %s", esp_err_to_name(err_status));
        }
        break;
    case ESP_ZB_BDB_SIGNAL_FORMATION:
        if (err_status == ESP_OK) {
            s_zb_started = true;
            ESP_LOGI(TAG, "Formed Zigbee network (PAN ID: 0x%04x, Channel: %d)",
                     esp_zb_get_pan_id(), esp_zb_get_current_channel());
            esp_zb_bdb_open_network(120);
        } else {
            ESP_LOGW(TAG, "Zigbee formation failed, retrying...");
            esp_zb_bdb_start_top_level_commissioning(ESP_ZB_BDB_MODE_NETWORK_FORMATION);
        }
        break;
    case ESP_ZB_ZDO_SIGNAL_DEVICE_ANNCE: {
        esp_zb_zdo_signal_device_annce_params_t *dev =
            (esp_zb_zdo_signal_device_annce_params_t *)esp_zb_app_signal_get_params(p_sg_p);
        ESP_LOGI(TAG, "Zigbee device joined: short=0x%04x", dev->device_short_addr);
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
    esp_zb_set_primary_network_channel_set(ESP_ZB_TRANSCEIVER_ALL_CHANNELS_MASK);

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
    char raw[128];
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
    char query[512] = "";
    char notice[128] = "";
    bool should_reboot = false;

    if (httpd_req_get_url_query_str(req, query, sizeof(query)) == ESP_OK) {
        char val[65];
        if (get_query_param(query, "permit", val, sizeof(val))) {
            permit_zb_join(60);
            snprintf(notice, sizeof(notice), "Zigbee pairing open for 60 seconds! Hold button on SNZB-01P now.");
        } else if (get_query_param(query, "swap", val, sizeof(val))) {
            xSemaphoreTake(s_lock, portMAX_DELAY);
            char tmp[MAX_ID_LEN];
            strncpy(tmp, s_p1_btn, sizeof(tmp));
            strncpy(s_p1_btn, s_p2_btn, sizeof(s_p1_btn));
            strncpy(s_p2_btn, tmp, sizeof(s_p2_btn));
            save_config();
            xSemaphoreGive(s_lock);
            snprintf(notice, sizeof(notice), "Swapped Player 1 and Player 2 buttons.");
        } else if (get_query_param(query, "p1", val, sizeof(val)) ||
                   get_query_param(query, "p2", val, sizeof(val))) {
            xSemaphoreTake(s_lock, portMAX_DELAY);
            if (get_query_param(query, "p1", val, sizeof(val))) {
                strncpy(s_p1_btn, val, sizeof(s_p1_btn) - 1);
            }
            if (get_query_param(query, "p2", val, sizeof(val))) {
                strncpy(s_p2_btn, val, sizeof(s_p2_btn) - 1);
            }
            save_config();
            xSemaphoreGive(s_lock);
            snprintf(notice, sizeof(notice), "Saved button assignment.");
        } else if (get_query_param(query, "ssid1", val, sizeof(val))) {
            xSemaphoreTake(s_lock, portMAX_DELAY);
            strncpy(s_ssid1, val, sizeof(s_ssid1) - 1);
            if (get_query_param(query, "pass1", val, sizeof(val)) && val[0] != '\0') {
                strncpy(s_pass1, val, sizeof(s_pass1) - 1);
            }
            if (get_query_param(query, "ssid2", val, sizeof(val))) {
                strncpy(s_ssid2, val, sizeof(s_ssid2) - 1);
            }
            if (get_query_param(query, "pass2", val, sizeof(val)) && val[0] != '\0') {
                strncpy(s_pass2, val, sizeof(s_pass2) - 1);
            }
            save_config();
            xSemaphoreGive(s_lock);
            snprintf(notice, sizeof(notice), "Wi-Fi saved! Rebooting in 2 seconds...");
            should_reboot = true;
        }
    }

    char *html = malloc(4096);
    if (!html) {
        httpd_resp_send_err(req, HTTPD_500_INTERNAL_SERVER_ERROR, "OOM");
        return ESP_OK;
    }

    xSemaphoreTake(s_lock, portMAX_DELAY);
    int n = 0;
    n += snprintf(html + n, 4096 - n,
        "<!doctype html><html><head><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
        "<title>Table Tennis C6 Config</title>"
        "<style>body{font-family:sans-serif;max-width:520px;margin:20px auto;padding:0 16px;background:#1f2937;color:#fff}"
        "input,button{width:100%%;padding:10px;margin:6px 0 12px;font-size:16px;box-sizing:border-box}"
        "button{cursor:pointer;font-weight:bold;background:#10b981;color:#000;border:none}"
        ".sec{background:#374151;padding:14px;margin-bottom:14px;border-radius:6px}"
        ".note{background:#065f46;padding:10px;margin-bottom:14px;border-radius:6px}"
        ".row{display:flex;gap:8px}a{color:#93c5fd}</style></head><body>"
        "<h2>Table Tennis ESP32-C6 Config</h2>");

    if (notice[0]) {
        n += snprintf(html + n, 4096 - n, "<div class='note'>%s</div>", notice);
    }

    if (!s_setup_ap_mode) {
        n += snprintf(html + n, 4096 - n,
            "<div class='sec'><h3>1. Zigbee Buttons (Sonoff SNZB-01P)</h3>"
            "<form method='get' action='/tennis/config'><input type='hidden' name='permit' value='1'>"
            "<button type='submit'>Open Zigbee Pairing (60s)</button></form>"
            "<p><strong>Last pressed:</strong> <code>%s</code> %s</p>",
            s_last_btn[0] ? s_last_btn : "None yet (press a button & refresh)",
            s_last_action);

        if (s_last_btn[0]) {
            n += snprintf(html + n, 4096 - n,
                "<div class='row'>"
                "<form method='get' action='/tennis/config' style='flex:1'><input type='hidden' name='p1' value='%s'><button type='submit'>Use as Player 1</button></form>"
                "<form method='get' action='/tennis/config' style='flex:1'><input type='hidden' name='p2' value='%s'><button type='submit'>Use as Player 2</button></form>"
                "</div>", s_last_btn, s_last_btn);
        }

        n += snprintf(html + n, 4096 - n,
            "<form method='get' action='/tennis/config'>"
            "<label>Player 1 Button ID</label><input name='p1' value='%s'>"
            "<label>Player 2 Button ID</label><input name='p2' value='%s'>"
            "<button type='submit'>Save Buttons</button></form>"
            "<form method='get' action='/tennis/config'><input type='hidden' name='swap' value='1'>"
            "<button type='submit'>Swap Player 1 &amp; Player 2</button></form></div>",
            s_p1_btn, s_p2_btn);
    }

    n += snprintf(html + n, 4096 - n,
        "<div class='sec'><h3>%sWi-Fi Settings</h3>"
        "<form method='get' action='/tennis/config'>"
        "<label>Wi-Fi 1 SSID (Home)</label><input name='ssid1' value='%s' required>"
        "<label>Wi-Fi 1 Password (leave blank to keep)</label><input type='password' name='pass1'>"
        "<label>Wi-Fi 2 SSID (Optional Phone Hotspot)</label><input name='ssid2' value='%s'>"
        "<label>Wi-Fi 2 Password (leave blank to keep)</label><input type='password' name='pass2'>"
        "<button type='submit'>Save Wi-Fi &amp; Reboot</button></form></div>",
        s_setup_ap_mode ? "" : "2. ", s_ssid1, s_ssid2);

    if (!s_setup_ap_mode) {
        n += snprintf(html + n, 4096 - n, "<p><a href='/tennis/'>&larr; Open Scoreboard</a></p>");
    }
    n += snprintf(html + n, 4096 - n, "</body></html>");
    xSemaphoreGive(s_lock);

    httpd_resp_set_type(req, "text/html");
    httpd_resp_sendstr(req, html);
    free(html);

    if (should_reboot) {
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

static void start_http_server(void) {
    httpd_config_t config = HTTPD_DEFAULT_CONFIG();
    config.uri_match_fn = httpd_uri_match_wildcard;
    config.max_uri_handlers = 8;
    config.stack_size = 8192;

    httpd_handle_t server = NULL;
    ESP_ERROR_CHECK(httpd_start(&server, &config));

    const httpd_uri_t u_root   = { .uri = "/",             .method = HTTP_GET, .handler = root_handler };
    const httpd_uri_t u_events = { .uri = "/tennis/events",.method = HTTP_GET, .handler = events_handler };
    const httpd_uri_t u_config = { .uri = "/tennis/config",.method = HTTP_GET, .handler = config_handler };
    const httpd_uri_t u_tennis = { .uri = "/tennis",       .method = HTTP_GET, .handler = tennis_wildcard_handler };
    const httpd_uri_t u_assets = { .uri = "/tennis/*",     .method = HTTP_GET, .handler = tennis_wildcard_handler };

    httpd_register_uri_handler(server, &u_root);
    httpd_register_uri_handler(server, &u_events);
    httpd_register_uri_handler(server, &u_config);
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
    ESP_LOGI(TAG, "Connecting to Wi-Fi AP%d: %s", ap_num, ssid);
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_STA, &wc));
    esp_wifi_connect();
}

static void wifi_event_handler(void *arg, esp_event_base_t base, int32_t id, void *data) {
    if (base == WIFI_EVENT && id == WIFI_EVENT_STA_START) {
        wifi_connect_ap(s_current_ap);
    } else if (base == WIFI_EVENT && id == WIFI_EVENT_STA_DISCONNECTED) {
        s_wifi_retries++;
        if (s_wifi_retries >= 5 && s_ssid2[0]) {
            s_wifi_retries = 0;
            s_current_ap = (s_current_ap == 1) ? 2 : 1;
            wifi_connect_ap(s_current_ap);
        } else {
            esp_wifi_connect();
        }
    } else if (base == IP_EVENT && id == IP_EVENT_STA_GOT_IP) {
        ip_event_got_ip_t *ev = (ip_event_got_ip_t *)data;
        ESP_LOGI(TAG, "Connected! Open http://" IPSTR "/tennis/", IP2STR(&ev->ip_info.ip));
        s_wifi_retries = 0;
        xEventGroupSetBits(s_wifi_ev, WIFI_CONNECTED_BIT);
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
            .password = SETUP_AP_PASS,
            .max_connection = 4,
            .authmode = WIFI_AUTH_WPA2_PSK,
            .channel = 1,
        },
    };
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_AP));
    ESP_ERROR_CHECK(esp_wifi_set_config(WIFI_IF_AP, &ap_cfg));
    ESP_ERROR_CHECK(esp_wifi_start());
    ESP_LOGI(TAG, "Setup AP started: SSID=%s PASS=%s (open http://192.168.4.1/)",
             SETUP_AP_SSID, SETUP_AP_PASS);
}

static void start_wifi_sta(void) {
    s_wifi_ev = xEventGroupCreate();
    esp_netif_create_default_wifi_sta();
    wifi_init_config_t cfg = WIFI_INIT_CONFIG_DEFAULT();
    ESP_ERROR_CHECK(esp_wifi_init(&cfg));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(WIFI_EVENT, ESP_EVENT_ANY_ID, &wifi_event_handler, NULL, NULL));
    ESP_ERROR_CHECK(esp_event_handler_instance_register(IP_EVENT, IP_EVENT_STA_GOT_IP, &wifi_event_handler, NULL, NULL));
    ESP_ERROR_CHECK(esp_wifi_set_mode(WIFI_MODE_STA));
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
                permit_zb_join(60);
            }
        }
        vTaskDelay(pdMS_TO_TICKS(100));
    }
}

void app_main(void) {
    esp_err_t ret = nvs_flash_init();
    if (ret == ESP_ERR_NVS_NO_FREE_PAGES || ret == ESP_ERR_NVS_NEW_VERSION_FOUND) {
        ESP_ERROR_CHECK(nvs_flash_erase());
        ret = nvs_flash_init();
    }
    ESP_ERROR_CHECK(ret);

    s_lock = xSemaphoreCreateMutex();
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
        return;
    }

    /* Normal mode: Wi-Fi STA + Zigbee Coordinator coexistence */
    ESP_ERROR_CHECK(esp_coex_wifi_i154_enable());
    start_wifi_sta();
    start_http_server();

    esp_zb_platform_config_t zb_plat = {
        .radio_config = { .radio_mode = ZB_RADIO_MODE_NATIVE },
        .host_config = { .host_connection_mode = ZB_HOST_CONNECTION_MODE_NONE },
    };
    ESP_ERROR_CHECK(esp_zb_platform_config(&zb_plat));
    xTaskCreate(zb_task, "zb_main", 6144, NULL, 5, NULL);
    xTaskCreate(boot_btn_task, "boot_btn", 3072, NULL, 3, NULL);
}
