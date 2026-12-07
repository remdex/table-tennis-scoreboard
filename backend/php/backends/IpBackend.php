<?php

interface IpBackend
{
    /** Store/update the device IP for the hash and prune entries older than 90 days. */
    public function save(string $hash, string $ip): bool;

    /** @return array|null ['ip' => string, 'ts' => int, 'updated_at' => string] or null if unknown */
    public function find(string $hash): ?array;
}
