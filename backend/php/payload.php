<?php

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Origin, X-Requested-With, Content-Type, Accept, API-Key, Authorization');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header("Content-Type: application/json");

// Handle OPTIONS request (CORS preflight) - just return 200 and exit
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// ---- Hash handling: each dashboard user passes ?hash=XXXX to get an isolated payload queue ----
$hash = isset($_GET['hash']) ? (string)$_GET['hash'] : '';
if ($hash !== '' && !preg_match('/^[A-Za-z0-9_-]{1,64}$/', $hash)) {
    http_response_code(400);
    echo json_encode(['status' => 'error', 'message' => 'Invalid hash']);
    exit();
}

// ---- Backend selection ----
try {
    $dbConfig = file_exists(__DIR__ . '/backends/settings/db_config.php') ? require __DIR__ . '/backends/settings/db_config.php' : ['enabled' => false];
    if (!empty($dbConfig['enabled'])) {
        require_once __DIR__ . '/backends/pdo/PdoBackend.php';
        $backend = new PdoBackend($dbConfig);
    } else {
        require_once __DIR__ . '/backends/json/JsonBackend.php';
        $backend = new JsonBackend();
    }

    if (isset($_GET['type'])) {
        if ($backend->add($hash, (int)$_GET['type'])) {
            echo json_encode(['status' => 'success', 'message' => 'Event added']);
        } else {
            http_response_code(500);
            echo json_encode(['status' => 'error', 'message' => 'Failed to save event']);
        }
    } else {
        echo json_encode($backend->fetchAndClear($hash), JSON_PRETTY_PRINT);
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Storage error']);
}
