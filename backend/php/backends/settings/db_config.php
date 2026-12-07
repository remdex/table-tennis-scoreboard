<?php
// Committed defaults: works out of the box with JSON file storage (no database).
//
// Do NOT put real credentials in this file. Override them without committing, using either:
//   1) backends/settings/db_config.local.php  (git-ignored) returning an array with any keys below, or
//   2) environment variables: TT_DB_ENABLED, TT_DB_HOST, TT_DB_PORT, TT_DB_DATABASE,
//      TT_DB_USERNAME, TT_DB_PASSWORD, TT_DB_CHARSET
// Precedence (highest first): environment variables > db_config.local.php > defaults below.

$config = [
    'enabled'  => false, // false = JSON files in backends/storage, true = MySQL
    'host'     => 'localhost',
    'port'     => 3306,
    'database' => '',
    'username' => '',
    'password' => '',
    'charset'  => 'utf8mb4',
];

$localFile = __DIR__ . '/db_config.local.php';
if (is_file($localFile)) {
    $local = require $localFile;
    if (is_array($local)) {
        $config = array_merge($config, $local);
    }
}

$env = [
    'enabled'  => 'TT_DB_ENABLED',
    'host'     => 'TT_DB_HOST',
    'port'     => 'TT_DB_PORT',
    'database' => 'TT_DB_DATABASE',
    'username' => 'TT_DB_USERNAME',
    'password' => 'TT_DB_PASSWORD',
    'charset'  => 'TT_DB_CHARSET',
];
foreach ($env as $key => $name) {
    $value = getenv($name);
    if ($value !== false && $value !== '') {
        $config[$key] = $value;
    }
}

$config['enabled'] = filter_var($config['enabled'], FILTER_VALIDATE_BOOLEAN);
$config['port'] = (int)$config['port'];

return $config;
