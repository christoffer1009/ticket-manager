import { AlertTriangle, Clock } from 'lucide-react';
import type { TicketPriorityValue, TicketStatusValue, UserRoleValue } from '@/types';
import { formatRelativeTime } from '@/lib/format';

const STATUS_STYLES: Record<TicketStatusValue, string> = {
    open: 'bg-sky-50 text-sky-700 ring-sky-200/80',
    in_progress: 'bg-amber-50 text-amber-800 ring-amber-200/80',
    resolved: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
    closed: 'bg-slate-100 text-slate-600 ring-slate-200/80',
};

const PRIORITY_STYLES: Record<TicketPriorityValue, string> = {
    low: 'bg-slate-100 text-slate-600 ring-slate-200/80',
    medium: 'bg-blue-50 text-blue-700 ring-blue-200/80',
    high: 'bg-orange-50 text-orange-700 ring-orange-200/80',
    critical: 'bg-rose-50 text-rose-700 ring-rose-200/80',
};

const ROLE_STYLES: Record<UserRoleValue, string> = {
    admin: 'bg-slate-900 text-white ring-slate-900',
    technician: 'bg-teal-50 text-teal-800 ring-teal-200/80',
    client: 'bg-slate-100 text-slate-700 ring-slate-200/80',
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
        return <span className="text-xs text-slate-400">Met / Closed</span>;
    }

    if (isOverdue) {
        return (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-200/80">
                <AlertTriangle className="h-3 w-3" />
                Overdue ({formatRelativeTime(slaDueAt)})
            </span>
        );
    }

    return (
        <span className="inline-flex items-center gap-1 text-xs text-slate-600">
            <Clock className="h-3 w-3 text-slate-400" />
            Due {formatRelativeTime(slaDueAt)}
        </span>
    );
}
