import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { useEffect, useState } from 'react';
import type { RealtimeConfig } from '@/types';

declare global {
    interface Window {
        Pusher?: typeof Pusher;
    }
}

export type ConnectionState = 'disabled' | 'connecting' | 'connected' | 'disconnected';

let echoInstance: Echo<'reverb'> | null = null;
let echoKey: string | null = null;

function getCsrfToken(): string {
    if (typeof document === 'undefined') return '';
    return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
}

export function getEcho(config: RealtimeConfig): Echo<'reverb'> | null {
    if (typeof window === 'undefined' || !config.enabled || !config.key || !config.host) {
        return null;
    }

    const cacheKey = `${config.key}@${config.scheme}://${config.host}:${config.port}`;
    if (echoInstance && echoKey === cacheKey) {
        return echoInstance;
    }

    window.Pusher = Pusher;

    const useTls = config.scheme === 'https';

    echoInstance = new Echo({
        broadcaster: 'reverb',
        key: config.key,
        wsHost: config.host,
        wsPort: config.port ?? 8080,
        wssPort: config.port ?? 443,
        forceTLS: useTls,
        enabledTransports: ['ws', 'wss'],
        authEndpoint: '/broadcasting/auth',
        auth: {
            headers: {
                'X-CSRF-TOKEN': getCsrfToken(),
                Accept: 'application/json',
            },
        },
    });
    echoKey = cacheKey;

    return echoInstance;
}

export function useRealtimeStatus(config: RealtimeConfig): ConnectionState {
    const [status, setStatus] = useState<ConnectionState>(() => (config.enabled ? 'connecting' : 'disabled'));

    useEffect(() => {
        const echo = getEcho(config);
        if (!echo) {
            setStatus('disabled');
            return;
        }

        const connection = echo.connector.pusher.connection;
        const mapState = (state: string): ConnectionState => {
            if (state === 'connected') return 'connected';
            if (state === 'connecting' || state === 'initialized') return 'connecting';
            return 'disconnected';
        };

        setStatus(mapState(connection.state));

        const handler = (states: { current: string }) => {
            setStatus(mapState(states.current));
        };

        connection.bind('state_change', handler);
        return () => {
            connection.unbind('state_change', handler);
        };
    }, [config.enabled, config.key, config.host, config.port, config.scheme]);

    return status;
}
