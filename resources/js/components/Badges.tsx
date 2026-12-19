import { AlertTriangle, Clock } from 'lucide-react';
import type { TicketPriorityValue, TicketStatusValue, UserRoleValue } from '@/types';
import { formatRelativeTime } from '@/lib/format';

const STATUS_STYLES: Record<TicketStatusValue, string> = {
    open: 'bg-sky-50 text-sky-700 ring-sky-200/80 dark:bg-sky-950/60 dark:text-sky-300 dark:ring-sky-800/70',
    in_progress:
        'bg-amber-50 text-amber-800 ring-amber-200/80 dark:bg-amber-950/60 dark:text-amber-300 dark:ring-amber-800/70',
    resolved:
        'bg-emerald-50 text-emerald-700 ring-emerald-200/80 dark:bg-emerald-950/60 dark:text-emerald-300 dark:ring-emerald-800/70',
    closed: 'bg-secondary text-muted-foreground ring-border',
};

const PRIORITY_STYLES: Record<TicketPriorityValue, string> = {
    low: 'bg-secondary text-muted-foreground ring-border',
    medium: 'bg-blue-50 text-blue-700 ring-blue-200/80 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-800/70',
    high: 'bg-orange-50 text-orange-700 ring-orange-200/80 dark:bg-orange-950/60 dark:text-orange-300 dark:ring-orange-800/70',
    critical:
        'bg-rose-50 text-rose-700 ring-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/70',
};

const ROLE_STYLES: Record<UserRoleValue, string> = {
    admin: 'bg-primary text-primary-foreground ring-primary',
    technician:
        'bg-teal-50 text-teal-800 ring-teal-200/80 dark:bg-teal-950/60 dark:text-teal-300 dark:ring-teal-800/70',
    client: 'bg-secondary text-secondary-foreground ring-border',
};

export function StatusBadge({ status, label }: { status: TicketStatusValue; label: string }) {
    return (
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLES[status]}`}>
            {label}
        </span>
    );
}

export function PriorityBadge({ priority, label }: { priority: TicketPriorityValue; label: string }) {
    return (
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${PRIORITY_STYLES[priority]}`}>
            {label}
        </span>
    );
}

export function RoleBadge({ role, label }: { role: UserRoleValue; label: string }) {
    return (
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${ROLE_STYLES[role]}`}>
            {label}
        </span>
    );
}

export function SlaBadge({
    status,
    isOverdue,
    slaDueAt,
}: {
    status: TicketStatusValue;
    isOverdue: boolean;
    slaDueAt: string | null;
}) {
    if (status === 'closed' || status === 'resolved') {
        return <span className="text-xs text-muted-foreground">Met / Closed</span>;
    }

    if (isOverdue) {
        return (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200/80 dark:bg-rose-950/60 dark:text-rose-300 dark:ring-rose-800/70">
                <AlertTriangle className="h-3 w-3" />
                Overdue ({formatRelativeTime(slaDueAt)})
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="h-3 w-3 opacity-70" />
            Due {formatRelativeTime(slaDueAt)}
        </span>
    );
}
