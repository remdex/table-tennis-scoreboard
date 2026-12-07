<?php

require_once __DIR__ . '/../IpBackend.php';

class JsonIpBackend implements IpBackend
{
    private string $file;

    public function __construct(?string $file = null)
    {
        $this->file = $file ?? dirname(__DIR__) . '/storage/ips.json';
    }

    private function load(): array
    {
        if (!file_exists($this->file) || filesize($this->file) === 0) {
            return [];
        }
        $fp = fopen($this->file, 'r');
        if (!$fp) {
            return [];
        }
        $data = [];
        if (flock($fp, LOCK_SH)) {
            $decoded = json_decode(stream_get_contents($fp) ?: '', true);
            flock($fp, LOCK_UN);
            if (is_array($decoded)) {
                $data = $decoded;
            }
        }
        fclose($fp);
        return $data;
    }

    public function save(string $hash, string $ip): bool
    {
        $fp = fopen($this->file, 'c+');
        if (!$fp) {
            return false;
        }
        if (!flock($fp, LOCK_EX)) {
            fclose($fp);
            return false;
        }
        $data = json_decode(stream_get_contents($fp) ?: '', true);
        if (!is_array($data)) {
            $data = [];
        }
        $now = time();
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
        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        fflush($fp);
        flock($fp, LOCK_UN);
        fclose($fp);
        return true;
    }

    public function find(string $hash): ?array
    {
        $entry = $this->load()[$hash] ?? null;
        return is_array($entry) ? $entry : null;
    }
}
