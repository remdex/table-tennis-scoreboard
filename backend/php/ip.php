<?php

$storeFile = __DIR__ . '/ips.json';

function loadIps(string $file): array {
    if (!file_exists($file) || filesize($file) === 0) {
        return [];
    }
    $fp = fopen($file, 'r');
    if (!$fp) {
        return [];
    }
    $data = [];
    if (flock($fp, LOCK_SH)) {
        $raw = stream_get_contents($fp);
        flock($fp, LOCK_UN);
        $decoded = json_decode($raw ?: '', true);
        if (is_array($decoded)) {
            $data = $decoded;
        }
    }
    fclose($fp);
    return $data;
}

function saveIps(string $file, array $data): bool {
    $fp = fopen($file, 'c+');
    if (!$fp) {
        return false;
    }
    $ok = false;
    if (flock($fp, LOCK_EX)) {
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        fflush($fp);
        flock($fp, LOCK_UN);
        $ok = true;
    }
    fclose($fp);
    return $ok;
}

$hash = isset($_GET['h']) ? trim((string)$_GET['h']) : '';
if ($hash === '' || !preg_match('/^[a-zA-Z0-9_-]{8,64}$/', $hash)) {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    echo "Missing or invalid hash parameter (?h=...).";
    exit;
}

// Mode 1: Device check-in (?h=<hash>&ip=<local_ip>)
if (isset($_GET['ip'])) {
    header('Content-Type: application/json; charset=utf-8');
    $ip = trim((string)$_GET['ip']);
    if (!filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV4)) {
        http_response_code(400);
        echo json_encode(['status' => 'error', 'message' => 'Invalid IPv4 address']);
        exit;
    }

    $data = loadIps($storeFile);
    $now = time();
    // Prune entries older than 90 days
    foreach ($data as $k => $entry) {
        if (!is_array($entry) || (($now - (int)($entry['ts'] ?? 0)) > 90 * 86400)) {
            unset($data[$k]);
        }
    }

    $data[$hash] = [
        'ip' => $ip,
        'ts' => $now,
        'updated_at' => gmdate('Y-m-d H:i:s') . ' UTC',
    ];

    if (saveIps($storeFile, $data)) {
        echo json_encode(['status' => 'ok', 'ip' => $ip]);
    } else {
        http_response_code(500);
        echo json_encode(['status' => 'error', 'message' => 'Failed to save IP']);
    }
    exit;
}

// Mode 2: Customer lookup (?h=<hash>)
$data = loadIps($storeFile);
$entry = $data[$hash] ?? null;

if (isset($_GET['format']) && $_GET['format'] === 'json') {
    header('Content-Type: application/json; charset=utf-8');
    if (!$entry) {
        http_response_code(404);
        echo json_encode(['status' => 'not_found']);
    } else {
        $ip = $entry['ip'];
        echo json_encode([
            'status' => 'ok',
            'ip' => $ip,
            'updated_at' => $entry['updated_at'] ?? '',
            'scoreboard' => "http://{$ip}/tennis/",
            'config' => "http://{$ip}/tennis/config",
        ]);
    }
    exit;
}

header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
$safeHash = htmlspecialchars($hash, ENT_QUOTES, 'UTF-8');
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <?php if (!$entry): ?><meta http-equiv="refresh" content="5"><?php endif; ?>
  <title>Table Tennis Device IP</title>
  <style>
    body { font-family: sans-serif; max-width: 480px; margin: 28px auto; padding: 0 16px; background: #1f2937; color: #fff; }
    .card { background: #374151; padding: 20px; border-radius: 8px; }
    .ip { font-size: 28px; font-weight: bold; color: #34d399; margin: 12px 0; font-family: monospace; }
    .btn { display: block; text-align: center; padding: 12px; margin: 10px 0; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 16px; }
    .btn-primary { background: #10b981; color: #000; }
    .btn-sec { background: #4b5563; color: #fff; }
    .meta { color: #d1d5db; font-size: 13px; margin-top: 12px; }
    code { background: #111827; padding: 2px 6px; border-radius: 4px; }
  </style>
</head>
<body>
  <div class="card">
    <h2>Table Tennis Scoreboard Device</h2>
    <?php if ($entry):
      $safeIp = htmlspecialchars($entry['ip'], ENT_QUOTES, 'UTF-8');
      $safeUpdated = htmlspecialchars($entry['updated_at'] ?? '', ENT_QUOTES, 'UTF-8');
    ?>
      <div class="ip"><?= $safeIp ?></div>
      <a class="btn btn-primary" href="http://<?= $safeIp ?>/tennis/">Open Scoreboard</a>
      <a class="btn btn-sec" href="http://<?= $safeIp ?>/tennis/config">Open Device Config</a>
      <a class="btn btn-sec" href="?h=<?= $safeHash ?>">Refresh</a>
      <p class="meta">Last check-in: <?= $safeUpdated ?></p>
      <p class="meta">Tip: Make sure your phone/iPad is on the same Wi-Fi network. On Apple/Windows/Linux devices you can also use <code>http://tabletennis.local/tennis/</code>.</p>
    <?php else: ?>
      <p>Waiting for device <code><?= $safeHash ?></code> to connect to Wi-Fi and report its IP...</p>
      <p class="meta">This page refreshes automatically every 5 seconds.</p>
      <a class="btn btn-sec" href="?h=<?= $safeHash ?>">Refresh Now</a>
    <?php endif; ?>
  </div>
</body>
</html>
