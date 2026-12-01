idf_component_register(
    SRCS "main.c"
    INCLUDE_DIRS "."
    REQUIRES nvs_flash esp_wifi esp_event esp_netif esp_http_server esp_coex driver esp_timer
)

littlefs_create_partition_image(storage ../web FLASH_IN_PROJECT)
