import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';

interface ConfirmModalProps {
    open: boolean;
    title: string;
    description: string;
    confirmLabel?: string;
    destructive?: boolean;
    processing?: boolean;
    onConfirm: () => void;
    onClose: () => void;
}

export function ConfirmModal({
    open,
    title,
    description,
    confirmLabel = 'Confirm',
    destructive = true,
    processing = false,
    onConfirm,
    onClose,
}: ConfirmModalProps) {
    return (
        <Dialog open={open} onClose={onClose} title={title} description={description}>
            <div className="mt-2 flex items-center justify-end gap-2.5">
                <Button type="button" variant="outline" onClick={onClose} disabled={processing}>
                    Cancel
                </Button>
                <Button
                    type="button"
                    variant={destructive ? 'destructive' : 'default'}
                    onClick={onConfirm}
                    disabled={processing}
                >
                    {processing ? 'Working...' : confirmLabel}
                </Button>
            </div>
        </Dialog>
    );
}
