<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

class HealthCheckController extends Controller
{
    public function health(): JsonResponse
    {
        return response()->json([
            'status' => 'ok',
            'service' => config('app.name'),
            'timestamp' => now()->toIso8601String(),
        ]);
    }

    public function ready(): JsonResponse
    {
        try {
            DB::connection()->getPdo();
            DB::select('SELECT 1');

            return response()->json([
                'status' => 'ready',
                'checks' => [
                    'database' => 'ok',
                ],
                'timestamp' => now()->toIso8601String(),
            ]);
        } catch (Throwable $exception) {
            return response()->json([
                'status' => 'degraded',
                'checks' => [
                    'database' => 'error',
                ],
                'timestamp' => now()->toIso8601String(),
            ], 503);
        }
    }
}
