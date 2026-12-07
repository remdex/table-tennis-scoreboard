-- Run once: mysql -u USER -p < schema.sql
CREATE DATABASE IF NOT EXISTS `tt`
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE `tt`;

CREATE TABLE IF NOT EXISTS `payload_events` (
    `id`         BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    `hash`       VARCHAR(64) NOT NULL DEFAULT '',   -- per-user dashboard hash ('' = default/no hash)
    `type`       INT NOT NULL,
    `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX `idx_hash_id` (`hash`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `device_ips` (
    `hash`       VARCHAR(64) NOT NULL PRIMARY KEY,
    `ip`         VARCHAR(15) NOT NULL,
    `updated_at` DATETIME NOT NULL,                 -- stored in UTC
    INDEX `idx_updated_at` (`updated_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
