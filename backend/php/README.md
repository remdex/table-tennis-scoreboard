# Backend API Documentation

This directory contains the PHP backend for handling game events (`payload.php`) and device IP check-ins (`ip.php`). Data can be stored in JSON files (default) or in MySQL.

## Supported Event Types

The system supports 5 different event types for tracking game state:

```js
export enum BacklogEventType {
  Player1Scored = 1,    // Player 1 scores a point
  Player2Scored = 2,    // Player 2 scores a point
  Player1Decrease = 3,  // Player 1 loses a point (correction)
  Player2Decrease = 4,  // Player 2 loses a point (correction)
  RestartGame = 5,      // Game is restarted
}
```

## Payload Structure

Events are returned as an array of objects. Each event contains:
- `type`: The event type (1-5 as defined above)
- `timestamp`: When the event occurred (YYYY-MM-DD HH:MM:SS format)

```json
[
    { "type": 1, "timestamp": "2025-08-06 07:08:51" },
    { "type": 2, "timestamp": "2025-08-06 07:08:52" }
]
```

## API Usage

### payload.php

| Request | Description |
|---------|-------------|
| `payload.php?type=N[&hash=H]` | Add event of type `N` to the queue |
| `payload.php[?hash=H]` | Return all queued events and clear them |

- Type `5` (restart) clears all earlier events in that queue before adding itself.
- `hash` is optional and gives each dashboard user an isolated queue. It must match `[A-Za-z0-9_-]{1,64}`, otherwise HTTP 400 is returned. Without a hash, the default shared queue is used.

### ip.php

| Request | Description |
|---------|-------------|
| `ip.php?h=H&ip=1.2.3.4` | Device check-in: store the IPv4 address for hash `H` |
| `ip.php?h=H` | HTML page showing the device IP and links (auto-refreshes until the device reports) |
| `ip.php?h=H&format=json` | JSON lookup (`ip`, `updated_at`, `scoreboard`, `config`); 404 if unknown |

`h` is required and must match `[a-zA-Z0-9_-]{8,64}`. Entries older than 90 days are pruned.

### Home Assistant Integration Example:

```yaml
shell_command:
  player_1_scored: 'curl -k "http://example.com/payload.php?type=1&hash=YOUR_HASH"'
  player_2_scored: 'curl -k "http://example.com/payload.php?type=2&hash=YOUR_HASH"'
  player_1_decrease: 'curl -k "http://example.com/payload.php?type=3&hash=YOUR_HASH"'
  player_2_decrease: 'curl -k "http://example.com/payload.php?type=4&hash=YOUR_HASH"'
  restart_game: 'curl -k "http://example.com/payload.php?type=5&hash=YOUR_HASH"'
```

## Storage Backends

Backends are classes implementing an interface; the endpoints choose one based on `backends/settings/db_config.php`.

| Interface | JSON class | MySQL (PDO) class |
|-----------|-----------|-------------------|
| `PayloadBackend` (`add`, `fetchAndClear`) | `JsonBackend` | `PdoBackend` |
| `IpBackend` (`save`, `find`) | `JsonIpBackend` | `PdoIpBackend` |

To add a new backend, implement the interface and add a branch in the "Backend selection" block of `payload.php` / `ip.php`.

### JSON (default)

Used when `'enabled' => false`. Files are stored in `backends/storage/`:
- `payload.json` - default event queue
- `payload_<hash>.json` - event queue per hash
- `ips.json` - device IPs

The web server user needs write access to this folder.

### MySQL

1. Create the database (`tt`) and tables:
   ```bash
   mysql -u USER -p < backends/doc/schema.sql
   ```
2. Configure credentials **without editing the committed `db_config.php`** (it defaults to JSON storage, so the app works out of the box). Use either:
   - a git-ignored file: copy `backends/settings/db_config.local.example.php` to `backends/settings/db_config.local.php`, fill it in and keep `'enabled' => true`; or
   - environment variables: `TT_DB_ENABLED=1`, `TT_DB_HOST`, `TT_DB_PORT`, `TT_DB_DATABASE`, `TT_DB_USERNAME`, `TT_DB_PASSWORD`, `TT_DB_CHARSET`.

   Precedence: environment variables > `db_config.local.php` > defaults in `db_config.php`.

Tables: `payload_events` (`hash`, `type`, `created_at`) and `device_ips` (`hash`, `ip`, `updated_at` in UTC).

Existing JSON data is not migrated automatically.

## Web Server Setup (Recommended: Serve `dist/` Directly)

Running `npm run build` in the repository root builds the web scoreboard into `dist/` and automatically generates thin PHP entrypoints `dist/payload.php` and `dist/ip.php` (via `scripts/postbuild-php.mjs`) that `require __DIR__ . '/../backend/php/...'`.

Simply point Nginx `root` or Apache `DocumentRoot` to `dist/`:
- No manual copying between `dist/` and `backend/php/`.
- `backend/php/backends/settings/` (DB password) and `backend/php/backends/storage/` (live JSON data) stay safely **outside** the web root and are never wiped on rebuild.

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

> **Security:** If you deploy `backend/php/` standalone inside a web root instead of using `dist/`, make sure `backends/settings/` and `backends/storage/` are not web-accessible (`backends/storage/.htaccess` denies access on Apache; add `deny all` rules for Nginx).

## Files

```
payload.php                      Event endpoint
ip.php                           Device IP endpoint
backends/
  PayloadBackend.php, IpBackend.php   Interfaces
  json/                          JSON file backends
  pdo/                           MySQL backends (+ PdoConnection)
  settings/db_config.php         Defaults (JSON storage) + override logic
  settings/db_config.local.php   Your private overrides (git-ignored)
  storage/                       JSON data files
  doc/schema.sql                 SQL schema (database + tables)
README.md                        This documentation
```
