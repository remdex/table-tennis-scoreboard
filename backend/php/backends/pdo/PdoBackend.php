<?php

require_once __DIR__ . '/../PayloadBackend.php';
require_once __DIR__ . '/PdoConnection.php';

class PdoBackend implements PayloadBackend
{
    private PDO $pdo;

    public function __construct(array $config)
    {
        $this->pdo = PdoConnection::create($config);
    }

    public function add(string $hash, int $type): bool
    {
        $this->pdo->beginTransaction();
        try {
            if ($type === 5) {
                $this->pdo->prepare('DELETE FROM payload_events WHERE hash = ?')->execute([$hash]);
            }
            $this->pdo->prepare('INSERT INTO payload_events (hash, type) VALUES (?, ?)')->execute([$hash, $type]);
            $this->pdo->commit();
            return true;
        } catch (Throwable $e) {
            $this->pdo->rollBack();
            throw $e;
        }
    }

    public function fetchAndClear(string $hash): array
    {
        $this->pdo->beginTransaction();
        try {
            $st = $this->pdo->prepare('SELECT id, type, created_at FROM payload_events WHERE hash = ? ORDER BY id FOR UPDATE');
            $st->execute([$hash]);
            $rows = $st->fetchAll();
            if ($rows) {
                $this->pdo->prepare('DELETE FROM payload_events WHERE hash = ? AND id <= ?')
                    ->execute([$hash, end($rows)['id']]);
            }
            $this->pdo->commit();
            return array_map(fn($r) => ['type' => (int)$r['type'], 'timestamp' => $r['created_at']], $rows);
        } catch (Throwable $e) {
            $this->pdo->rollBack();
            throw $e;
        }
    }
}
