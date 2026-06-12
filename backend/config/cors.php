<?php

/**
 * CORS locked to the SPA origins with credentials support — required for Sanctum's
 * cookie-based SPA auth from the Vite dev server (PLAN.md §5). In demo mode the SPA
 * is served same-origin on :8080 and CORS never triggers.
 */
return [

    'paths' => ['api/*', 'sanctum/csrf-cookie'],

    'allowed_methods' => ['*'],

    'allowed_origins' => array_values(array_filter([
        env('FRONTEND_URL', 'http://localhost:5173'),
        env('APP_URL', 'http://localhost:8080'),
    ])),

    'allowed_origins_patterns' => [],

    'allowed_headers' => ['*'],

    'exposed_headers' => [],

    'max_age' => 0,

    'supports_credentials' => true,

];
