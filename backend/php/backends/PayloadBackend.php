<?php

interface PayloadBackend
{
    /** Add an event for the hash. Type 5 clears the hash's previous events first. */
    public function add(string $hash, int $type): bool;

    /** Return all events for the hash and remove them. */
    public function fetchAndClear(string $hash): array;
}
