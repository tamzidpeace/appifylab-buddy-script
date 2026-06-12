<?php

declare(strict_types=1);

namespace App\Support;

final class Cursor
{
    /**
     * Encode a keyset position (raw DB created_at string + id) as an opaque
     * URL-safe cursor token.
     */
    public static function encode(string $createdAt, int $id): string
    {
        $json = (string) json_encode(['ts' => $createdAt, 'id' => $id]);

        return rtrim(strtr(base64_encode($json), '+/', '-_'), '=');
    }

    /**
     * Decode a cursor token back to its keyset position; malformed or missing
     * tokens resolve to null (first page).
     *
     * @return array{ts: string, id: int}|null
     */
    public static function decode(?string $cursor): ?array
    {
        if ($cursor === null || $cursor === '') {
            return null;
        }

        $json = base64_decode(strtr($cursor, '-_', '+/'), true);
        if ($json === false) {
            return null;
        }

        $payload = json_decode($json, true);
        if (! is_array($payload) || ! is_string($payload['ts'] ?? null) || ! is_numeric($payload['id'] ?? null)) {
            return null;
        }

        if (strtotime($payload['ts']) === false) {
            return null;
        }

        return ['ts' => $payload['ts'], 'id' => (int) $payload['id']];
    }
}
