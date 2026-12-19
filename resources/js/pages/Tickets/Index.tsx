import { Head, Link, router, usePage } from '@inertiajs/react';
import { MessageSquare, Plus, RotateCcw, Search, Ticket as TicketIcon } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PriorityBadge, SlaBadge, StatusBadge } from '@/components/Badges';
import { AppLayout } from '@/layouts/AppLayout';
import { formatRelativeTime, getInitials } from '@/lib/format';
import type { Paginated, SelectOption, SharedProps, TicketListItem } from '@/types';

interface TicketsIndexProps {
    tickets: Paginated<TicketListItem>;
    filters: {
        search?: string;
        status?: string;
        priority?: string;
        category?: string;
        assignment?: string;
    };
    summary: {
        total: number;
        active: number;
        overdue: number;
        unassigned: number;
    };
    options: {
        statuses: SelectOption[];
        priorities: SelectOption[];
        categories: SelectOption[];
    };
}

export default function TicketsIndex({ tickets, filters, summary, options }: TicketsIndexProps) {
    const { auth } = usePage<SharedProps>().props;
    const isStaff = auth.user?.is_staff ?? false;

    const [search, setSearch] = useState(filters.search ?? '');

    const applyFilters = (patch: Record<string, string | undefined>) => {
        const next: Record<string, string> = {};
        const merged = { ...filters, search, ...patch };
        for (const [key, value] of Object.entries(merged)) {
            if (value && value.trim() !== '') {
                next[key] = value.trim();
            }
        }
        router.get('/tickets', next, { preserveState: true, replace: true });
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyFilters({ search });
    };

    const hasActiveFilters = Boolean(
        filters.search || filters.status || filters.priority || filters.category || filters.assignment,
    );

    const clearFilters = () => {
        setSearch('');
        router.get('/tickets', {}, { preserveState: true, replace: true });
    };

    return (
        <AppLayout>
            <Head title="Tickets" />

            <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
                            {isStaff ? 'Support Queue' : 'My Tickets'}
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            {isStaff
                                ? 'Track incoming requests, manage SLA deadlines, and coordinate resolutions.'
                                : 'Create and follow the progress of your support requests.'}
                        </p>
                    </div>
                    <Link
                        href="/tickets/create"
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
                    >
                        <Plus className="h-4 w-4" />
                        New Ticket
                    </Link>
                </div>

                {/* Compact Operational Summary Strip */}
                <div className={`grid gap-3 ${isStaff ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-3'}`}>
                    <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-2xs">
                        <div className="text-xs font-medium text-slate-500">Total Tickets</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{summary.total}</div>
                    </div>
                    <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-2xs">
                        <div className="text-xs font-medium text-slate-500">Active (Open / In Progress)</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-sky-700">{summary.active}</div>
                    </div>
                    <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-2xs">
                        <div className="text-xs font-medium text-slate-500">SLA Overdue</div>
                        <div
                            className={`mt-1 text-2xl font-semibold tabular-nums ${
                                summary.overdue > 0 ? 'text-rose-600' : 'text-slate-900'
                            }`}
                        >
                            {summary.overdue}
                        </div>
                    </div>
                    {isStaff && (
                        <div className="rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-2xs">
                            <div className="text-xs font-medium text-slate-500">Unassigned Active</div>
                            <div className="mt-1 text-2xl font-semibold tabular-nums text-amber-700">
                                {summary.unassigned}
                            </div>
                        </div>
                    )}
                </div>

                {/* Filter Bar */}
                <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <form onSubmit={handleSearchSubmit} className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search title or description..."
                                aria-label="Search tickets"
                                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-2 pr-3 pl-9 text-sm text-slate-900 transition placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                            />
                        </form>

                        <div className="flex flex-wrap items-center gap-2">
                            <select
                                aria-label="Filter by status"
                                value={filters.status ?? ''}
                                onChange={(e) => applyFilters({ status: e.target.value })}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
                            >
                                <option value="">All statuses</option>
                                <option value="active">Active (Open + In Progress)</option>
                                <option value="not_closed">Not Closed</option>
                                {options.statuses.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Filter by priority"
                                value={filters.priority ?? ''}
                                onChange={(e) => applyFilters({ priority: e.target.value })}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
                            >
                                <option value="">All priorities</option>
                                {options.priorities.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>

                            <select
                                aria-label="Filter by category"
                                value={filters.category ?? ''}
                                onChange={(e) => applyFilters({ category: e.target.value })}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
                            >
                                <option value="">All categories</option>
                                {options.categories.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>

                            {isStaff && (
                                <select
                                    aria-label="Filter by assignment"
                                    value={filters.assignment ?? ''}
                                    onChange={(e) => applyFilters({ assignment: e.target.value })}
                                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-900 focus:outline-none"
                                >
                                    <option value="">Any assignee</option>
                                    <option value="mine">Assigned to me</option>
                                    <option value="unassigned">Unassigned</option>
                                </select>
                            )}

                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Reset
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Tickets Table */}
                <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
                    {tickets.data.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                                <TicketIcon className="h-6 w-6" />
                            </div>
                            <h2 className="mt-4 text-sm font-semibold text-slate-900">No tickets found</h2>
                            <p className="mt-1 max-w-sm text-sm text-slate-500">
                                {hasActiveFilters
                                    ? 'Try adjusting or clearing your filters to see matching tickets.'
                                    : 'Get started by opening your first support ticket.'}
                            </p>
                            {hasActiveFilters ? (
                                <button
                                    type="button"
                                    onClick={clearFilters}
                                    className="mt-4 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Clear filters
                                </button>
                            ) : (
                                <Link
                                    href="/tickets/create"
                                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800"
                                >
                                    <Plus className="h-4 w-4" />
                                    Create ticket
                                </Link>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                                    <thead className="bg-slate-50/80 text-xs font-medium uppercase tracking-wider text-slate-500">
                                        <tr>
                                            <th className="px-4 py-3">Ticket</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Priority</th>
                                            <th className="px-4 py-3">Assignee</th>
                                            <th className="px-4 py-3">SLA</th>
                                            <th className="px-4 py-3 text-right">Created</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {tickets.data.map((ticket) => (
                                            <tr key={ticket.id} className="transition hover:bg-slate-50/80">
                                                <td className="max-w-md px-4 py-3.5">
                                                    <Link
                                                        href={`/tickets/${ticket.id}`}
                                                        className="group block"
                                                    >
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-xs text-slate-400">
                                                                #{ticket.id}
                                                            </span>
                                                            <span className="font-medium text-slate-900 group-hover:text-sky-700">
                                                                {ticket.title}
                                                            </span>
                                                        </div>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                                                            <span>{ticket.category_label}</span>
                                                            <span>·</span>
                                                            <span>by {ticket.requester?.name ?? 'Unknown'}</span>
                                                            {ticket.comments_count > 0 && (
                                                                <>
                                                                    <span>·</span>
                                                                    <span className="inline-flex items-center gap-1">
                                                                        <MessageSquare className="h-3 w-3" />
                                                                        {ticket.comments_count}
                                                                    </span>
                                                                </>
                                                            )}
                                                        </div>
                                                    </Link>
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5">
                                                    <StatusBadge status={ticket.status} label={ticket.status_label} />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5">
                                                    <PriorityBadge
                                                        priority={ticket.priority}
                                                        label={ticket.priority_label}
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5">
                                                    {ticket.assignee ? (
                                                        <div className="flex items-center gap-2">
                                                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-200 text-[11px] font-semibold text-slate-700">
                                                                {getInitials(ticket.assignee.name)}
                                                            </span>
                                                            <span className="text-slate-700">{ticket.assignee.name}</span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs italic text-slate-400">Unassigned</span>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5">
                                                    <SlaBadge
                                                        status={ticket.status}
                                                        isOverdue={ticket.is_overdue}
                                                        slaDueAt={ticket.sla_due_at}
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-slate-500">
                                                    {formatRelativeTime(ticket.created_at)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Pagination */}
                            {tickets.last_page > 1 && (
                                <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/50 px-4 py-3 sm:flex-row">
                                    <p className="text-xs text-slate-500">
                                        Showing <span className="font-medium text-slate-700">{tickets.from}</span>–
                                        <span className="font-medium text-slate-700">{tickets.to}</span> of{' '}
                                        <span className="font-medium text-slate-700">{tickets.total}</span> tickets
                                    </p>
                                    <nav className="flex items-center gap-1" aria-label="Pagination">
                                        {tickets.links.map((link, idx) => (
                                            <Link
                                                key={idx}
                                                href={link.url ?? '#'}
                                                preserveState
                                                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                                                    link.active
                                                        ? 'bg-slate-900 text-white'
                                                        : link.url
                                                          ? 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                                          : 'pointer-events-none text-slate-300'
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ))}
                                    </nav>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
