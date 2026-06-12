<?php

use App\Http\Controllers\Api\Auth\LoginController;
use App\Http\Controllers\Api\Auth\LogoutController;
use App\Http\Controllers\Api\Auth\RegisterController;
use Illuminate\Support\Facades\Route;

/*
 * Session-bound auth endpoints (PLAN.md §7) — kept on their /api/* contract paths but
 * registered in the web group so they get the session + CSRF stack unconditionally
 * (Sanctum SPA cookie mode: the SPA fetches /sanctum/csrf-cookie, then posts here).
 */

Route::prefix('api')->group(function () {
    Route::post('/register', RegisterController::class)->middleware('throttle:login');
    Route::post('/login', LoginController::class)->middleware('throttle:login');
    Route::post('/logout', LogoutController::class)->middleware('auth:sanctum');
});

Route::get('/', function () {
    return view('welcome');
});
