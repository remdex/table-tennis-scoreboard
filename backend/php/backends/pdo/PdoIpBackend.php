<?php

require_once __DIR__ . '/../IpBackend.php';
require_once __DIR__ . '/PdoConnection.php';

class PdoIpBackend implements IpBackend
{
    private PDO $pdo;

    public function __construct(array $config)
    {
        $this->pdo = PdoConnection::create($config);
    }

    public function save(string $hash, string $ip): bool
    {
        $this->pdo->prepare('DELETE FROM device_ips WHERE updated_at < (UTC_TIMESTAMP() - INTERVAL 90 DAY)')->execute();
        $this->pdo->prepare(
            'INSERT INTO device_ips (hash, ip, updated_at) VALUES (?, ?, UTC_TIMESTAMP())
             ON DUPLICATE KEY UPDATE ip = VALUES(ip), updated_at = VALUES(updated_at)'
        )->execute([$hash, $ip]);
        return true;
    }

    public function find(string $hash): ?array
    {
        $st = $this->pdo->prepare('SELECT ip, UNIX_TIMESTAMP(CONVERT_TZ(updated_at, \'+00:00\', @@session.time_zone)) AS ts, updated_at FROM device_ips WHERE hash = ?');
        $st->execute([$hash]);
        $r = $st->fetch();
        if (!$r) {
            return null;
        }
        return ['ip' => $r['ip'], 'ts' => (int)$r['ts'], 'updated_at' => $r['updated_at'] . ' UTC'];
    }
}
