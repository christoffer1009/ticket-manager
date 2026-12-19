<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}" suppressHydrationWarning>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">
        <meta name="description" content="Ticket Manager — Multi-role help desk with real-time Reverb updates, RBAC, SLA tracking, and operational analytics.">
        <title inertia>{{ config('app.name', 'Ticket Manager') }}</title>
        <script>
            (function () {
                try {
                    var stored = localStorage.getItem('tm-theme');
                    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                    var isDark = stored === 'dark' || ((!stored || stored === 'system') && prefersDark);
                    document.documentElement.classList.toggle('dark', isDark);
                } catch (e) {}
            })();
        </script>
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=inter:400,500,600,700&display=swap" rel="stylesheet" />
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body class="bg-background font-sans text-foreground antialiased selection:bg-primary selection:text-primary-foreground">
        @inertia
    </body>
</html>
