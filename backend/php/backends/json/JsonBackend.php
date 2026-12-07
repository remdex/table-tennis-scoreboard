<?php

require_once __DIR__ . '/../PayloadBackend.php';

class JsonBackend implements PayloadBackend
{
    private string $dir;

    public function __construct(?string $dir = null)
    {
        $this->dir = $dir ?? dirname(__DIR__) . '/storage';
    }

    private function path(string $hash): string
    {
        return $this->dir . '/' . ($hash === '' ? 'payload.json' : 'payload_' . $hash . '.json');
    }

    public function add(string $hash, int $type): bool
    {
        $h = fopen($this->path($hash), 'c+');
        if (!$h || !flock($h, LOCK_EX)) {
            if ($h) { fclose($h); }
            return false;
        }
        $events = json_decode(stream_get_contents($h), true);
        if (!is_array($events) || $type === 5) {
            $events = [];
        }
        $events[] = ['type' => $type, 'timestamp' => date('Y-m-d H:i:s')];
        ftruncate($h, 0);
        rewind($h);
        fwrite($h, json_encode($events, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES));
        fflush($h);
        flock($h, LOCK_UN);
        fclose($h);
        return true;
    }

    public function fetchAndClear(string $hash): array
    {
        $path = $this->path($hash);
        if (!file_exists($path)) {
            return [];
        }
        $h = fopen($path, 'c+');
        if (!$h || !flock($h, LOCK_EX)) {
            if ($h) { fclose($h); }
            return [];
        }
        $events = json_decode(stream_get_contents($h), true);
        ftruncate($h, 0);
        flock($h, LOCK_UN);
        fclose($h);
        return is_array($events) ? $events : [];
    }
}
