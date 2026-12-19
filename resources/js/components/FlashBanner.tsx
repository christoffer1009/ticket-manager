import { usePage } from '@inertiajs/react';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SharedProps } from '@/types';

export function FlashBanner() {
    const { flash } = usePage<SharedProps>().props;
    const [dismissedKey, setDismissedKey] = useState<string | null>(null);

    const activeMessage = flash.error ?? flash.success;
    const activeType = flash.error ? 'error' : flash.success ? 'success' : null;
    const messageKey = activeMessage ? `${activeType}:${activeMessage}` : null;

    useEffect(() => {
        if (!messageKey) return;
        const timer = window.setTimeout(() => setDismissedKey(messageKey), 5000);
        return () => window.clearTimeout(timer);
    }, [messageKey]);

    if (!activeMessage || !activeType || dismissedKey === messageKey) {
        return null;
    }

    const isError = activeType === 'error';

    return (
        <div
            role="status"
            className={`mb-5 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
                isError
                    ? 'border-rose-200 bg-rose-50 text-rose-800'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
        >
            <div className="flex items-center gap-2.5">
                {isError ? (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{activeMessage}</span>
            </div>
            <button
                type="button"
                onClick={() => setDismissedKey(messageKey)}
                className="rounded p-0.5 opacity-70 transition hover:opacity-100"
                aria-label="Dismiss message"
            >
                <X className="h-4 w-4" />
            </button>
        </div>
    );
}
