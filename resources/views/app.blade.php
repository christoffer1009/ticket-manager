<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="description" content="Ticket Manager — Multi-role help desk with role-based access control, SLA tracking, and operational analytics.">
        <title inertia>{{ config('app.name', 'Ticket Manager') }}</title>
        <link rel="preconnect" href="https://fonts.bunny.net">
        <link href="https://fonts.bunny.net/css?family=inter:400,500,600,700&display=swap" rel="stylesheet" />
        @viteReactRefresh
        @vite(['resources/css/app.css', 'resources/js/app.tsx'])
        @inertiaHead
    </head>
    <body class="bg-slate-50 font-sans text-slate-900 antialiased selection:bg-slate-900 selection:text-white">
        @inertia
    </body>
</html>
