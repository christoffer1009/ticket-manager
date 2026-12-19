import { Head, Link, router, usePage } from '@inertiajs/react';
import { MessageSquare, Plus, RotateCcw, Search, Ticket as TicketIcon } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PriorityBadge, SlaBadge, StatusBadge } from '@/components/Badges';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/form';
import { AppLayout } from '@/layouts/AppLayout';
import { getEcho } from '@/lib/echo';
import { formatRelativeTime, getInitials } from '@/lib/format';
import type { Paginated, SelectOption, SharedProps, TicketChangedPayload, TicketListItem } from '@/types';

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
    const { auth, realtime } = usePage<SharedProps>().props;
    const user = auth.user;
    const isStaff = user?.is_staff ?? false;

    const [search, setSearch] = useState(filters.search ?? '');

    useEffect(() => {
        if (!user) return;
        const echo = getEcho(realtime);
        if (!echo) return;

        const channelName = isStaff ? 'staff.tickets' : `client.${user.id}.tickets`;
        const channel = echo.private(channelName);

        channel.listen('.ticket.changed', (payload: TicketChangedPayload) => {
            if (payload.actor_id === user.id) {
                return;
            }
            router.reload({ only: ['tickets', 'summary'] });
            toast.info(payload.summary, {
                description: payload.title,
            });
        });

        return () => {
            channel.stopListening('.ticket.changed');
            echo.leave(channelName);
        };
    }, [user?.id, isStaff, realtime]);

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
                        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                            {isStaff ? 'Support Queue' : 'My Tickets'}
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            {isStaff
                                ? 'Track incoming requests, manage SLA deadlines, and coordinate resolutions in real time.'
                                : 'Create and follow the progress of your support requests.'}
                        </p>
                    </div>
                    <Link href="/tickets/create" className={buttonVariants()}>
                        <Plus className="h-4 w-4" />
                        New Ticket
                    </Link>
                </div>

                {/* Operational Summary Strip */}
                <div className={`grid gap-3 ${isStaff ? 'grid-cols-2 lg:grid-cols-4' : 'grid-cols-3'}`}>
                    <Card className="px-4 py-3.5">
                        <div className="text-xs font-medium text-muted-foreground">Total Tickets</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{summary.total}</div>
                    </Card>
                    <Card className="px-4 py-3.5">
                        <div className="text-xs font-medium text-muted-foreground">Active (Open / In Progress)</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                            {summary.active}
                        </div>
                    </Card>
                    <Card className="px-4 py-3.5">
                        <div className="text-xs font-medium text-muted-foreground">SLA Overdue</div>
                        <div
                            className={`mt-1 text-2xl font-semibold tabular-nums ${
                                summary.overdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'
                            }`}
                        >
                            {summary.overdue}
                        </div>
                    </Card>
                    {isStaff && (
                        <Card className="px-4 py-3.5">
                            <div className="text-xs font-medium text-muted-foreground">Unassigned Active</div>
                            <div className="mt-1 text-2xl font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                                {summary.unassigned}
                            </div>
                        </Card>
                    )}
                </div>

                {/* Filter Bar */}
                <Card className="p-4">
                    <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
                        <form onSubmit={handleSearchSubmit} className="relative flex-1">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                            <Input
                                type="search"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search title or description..."
                                aria-label="Search tickets"
                                className="pl-9"
                            />
                        </form>

                        <div className="flex flex-wrap items-center gap-2">
                            <Select
                                aria-label="Filter by status"
                                value={filters.status ?? ''}
                                onChange={(e) => applyFilters({ status: e.target.value })}
                            >
                                <option value="">All statuses</option>
                                <option value="active">Active (Open + In Progress)</option>
                                <option value="not_closed">Not Closed</option>
                                {options.statuses.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </Select>

                            <Select
                                aria-label="Filter by priority"
                                value={filters.priority ?? ''}
                                onChange={(e) => applyFilters({ priority: e.target.value })}
                            >
                                <option value="">All priorities</option>
                                {options.priorities.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </Select>

                            <Select
                                aria-label="Filter by category"
                                value={filters.category ?? ''}
                                onChange={(e) => applyFilters({ category: e.target.value })}
                            >
                                <option value="">All categories</option>
                                {options.categories.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </Select>

                            {isStaff && (
                                <Select
                                    aria-label="Filter by assignment"
                                    value={filters.assignment ?? ''}
                                    onChange={(e) => applyFilters({ assignment: e.target.value })}
                                >
                                    <option value="">Any assignee</option>
                                    <option value="mine">Assigned to me</option>
                                    <option value="unassigned">Unassigned</option>
                                </Select>
                            )}

                            {hasActiveFilters && (
                                <Button type="button" variant="outline" onClick={clearFilters}>
                                    <RotateCcw className="h-3.5 w-3.5" />
                                    Reset
                                </Button>
                            )}
                        </div>
                    </div>
                </Card>

                {/* Tickets Table */}
                <Card className="overflow-hidden">
                    {tickets.data.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
                                <TicketIcon className="h-6 w-6" />
                            </div>
                            <h2 className="mt-4 text-sm font-semibold text-foreground">No tickets found</h2>
                            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                                {hasActiveFilters
                                    ? 'Try adjusting or clearing your filters to see matching tickets.'
                                    : 'Get started by opening your first support ticket.'}
                            </p>
                            {hasActiveFilters ? (
                                <Button type="button" variant="outline" onClick={clearFilters} className="mt-4">
                                    Clear filters
                                </Button>
                            ) : (
                                <Link href="/tickets/create" className={`${buttonVariants()} mt-4`}>
                                    <Plus className="h-4 w-4" />
                                    Create ticket
                                </Link>
                            )}
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-border text-left text-sm">
                                    <thead className="bg-muted/60 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                        <tr>
                                            <th className="px-4 py-3">Ticket</th>
                                            <th className="px-4 py-3">Status</th>
                                            <th className="px-4 py-3">Priority</th>
                                            <th className="px-4 py-3">Assignee</th>
                                            <th className="px-4 py-3">SLA</th>
                                            <th className="px-4 py-3 text-right">Created</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-border">
                                        {tickets.data.map((ticket) => (
                                            <tr key={ticket.id} className="transition hover:bg-muted/40">
                                                <td className="max-w-md px-4 py-3.5">
                                                    <Link href={`/tickets/${ticket.id}`} className="group block">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-mono text-xs text-muted-foreground">
                                                                #{ticket.id}
                                                            </span>
                                                            <span className="font-medium text-foreground group-hover:text-sky-600 dark:group-hover:text-sky-400">
                                                                {ticket.title}
                                                            </span>
                                                        </div>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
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
                                                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-secondary text-[11px] font-semibold text-secondary-foreground">
                                                                {getInitials(ticket.assignee.name)}
                                                            </span>
                                                            <span className="text-foreground">{ticket.assignee.name}</span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs italic text-muted-foreground">Unassigned</span>
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5">
                                                    <SlaBadge
                                                        status={ticket.status}
                                                        isOverdue={ticket.is_overdue}
                                                        slaDueAt={ticket.sla_due_at}
                                                    />
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-3.5 text-right text-xs text-muted-foreground">
                                                    {formatRelativeTime(ticket.created_at)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {tickets.last_page > 1 && (
                                <div className="flex flex-col items-center justify-between gap-3 border-t border-border bg-muted/40 px-4 py-3 sm:flex-row">
                                    <p className="text-xs text-muted-foreground">
                                        Showing <span className="font-medium text-foreground">{tickets.from}</span>–
                                        <span className="font-medium text-foreground">{tickets.to}</span> of{' '}
                                        <span className="font-medium text-foreground">{tickets.total}</span> tickets
                                    </p>
                                    <nav className="flex items-center gap-1" aria-label="Pagination">
                                        {tickets.links.map((link, idx) => (
                                            <Link
                                                key={idx}
                                                href={link.url ?? '#'}
                                                preserveState
                                                className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                                                    link.active
                                                        ? 'bg-primary text-primary-foreground'
                                                        : link.url
                                                          ? 'border border-border bg-card text-foreground hover:bg-accent'
                                                          : 'pointer-events-none text-muted-foreground/40'
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        ))}
                                    </nav>
                                </div>
                            )}
                        </>
                    )}
                </Card>
            </div>
        </AppLayout>
    );
}
