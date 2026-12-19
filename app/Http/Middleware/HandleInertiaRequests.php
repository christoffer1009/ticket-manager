<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that is loaded on the first page visit.
     */
    protected $rootView = 'app';

    /**
     * Determine the current asset version.
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        $reverbEnabled = config('broadcasting.default') === 'reverb'
            && ! empty(config('broadcasting.connections.reverb.key'));

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role->value,
                    'role_label' => $user->role->label(),
                    'is_admin' => $user->isAdmin(),
                    'is_staff' => $user->isStaff(),
                ] : null,
            ],
            'flash' => [
                'id' => fn () => ($request->session()->has('success') || $request->session()->has('error'))
                    ? (string) microtime(true)
                    : null,
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
            'demo_mode' => (bool) config('app.demo_mode', false),
            'realtime' => [
                'enabled' => $reverbEnabled,
                'key' => $reverbEnabled ? config('broadcasting.connections.reverb.key') : null,
                'host' => $reverbEnabled ? config('broadcasting.connections.reverb.options.host', '127.0.0.1') : null,
                'port' => $reverbEnabled ? (int) config('broadcasting.connections.reverb.options.port', 8080) : null,
                'scheme' => $reverbEnabled ? config('broadcasting.connections.reverb.options.scheme', 'http') : null,
            ],
        ];
    }
}
