import { usePage } from '@inertiajs/react';
import { useEffect, useRef } from 'react';
import { toast } from 'sonner';
import type { SharedProps } from '@/types';

export function FlashToaster() {
    const { flash } = usePage<SharedProps>().props;
    const lastId = useRef<string | null>(null);

    useEffect(() => {
        const key = flash.id ?? `${flash.success ?? ''}|${flash.error ?? ''}`;
        if (!flash.success && !flash.error) {
            return;
        }
        if (lastId.current === key) {
            return;
        }
        lastId.current = key;

        if (flash.success) {
            toast.success(flash.success);
        }
        if (flash.error) {
            toast.error(flash.error);
        }
    }, [flash.id, flash.success, flash.error]);

    return null;
}
