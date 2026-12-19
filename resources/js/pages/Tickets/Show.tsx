import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    ArrowLeft,
    Edit3,
    Eye,
    History,
    Lock,
    Pencil,
    Send,
    Trash2,
    UserCheck,
    UserPlus,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PriorityBadge, RoleBadge, SlaBadge, StatusBadge } from '@/components/Badges';
import { ConfirmModal } from '@/components/ConfirmModal';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Select, Textarea } from '@/components/ui/form';
import { AppLayout } from '@/layouts/AppLayout';
import { getEcho } from '@/lib/echo';
import { formatDateTime, formatRelativeTime, getInitials } from '@/lib/format';
import type {
    ActivityItem,
    CommentItem,
    CommentPostedPayload,
    PresenceMember,
    SelectOption,
    SharedProps,
    StaffOption,
    TicketChangedPayload,
    TicketDetail,
} from '@/types';

interface TicketShowProps {
    ticket: TicketDetail;
    comments: CommentItem[];
    activities: ActivityItem[];
    allowed_statuses: SelectOption[];
    staff: StaffOption[];
    can: {
        update: boolean;
        delete: boolean;
        assign_to_self: boolean;
        assign_to_other: boolean;
        comment: boolean;
        comment_internal: boolean;
    };
}

export default function TicketsShow({
    ticket,
    comments,
    activities,
    allowed_statuses,
    staff,
    can,
}: TicketShowProps) {
    const { auth, realtime } = usePage<SharedProps>().props;
    const user = auth.user;

    const [deleteTicketOpen, setDeleteTicketOpen] = useState(false);
    const [deletingTicket, setDeletingTicket] = useState(false);
    const [commentToDelete, setCommentToDelete] = useState<CommentItem | null>(null);
    const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
    const [activeViewers, setActiveViewers] = useState<PresenceMember[]>([]);

    const commentForm = useForm({
        body: '',
        is_internal: false,
    });

    const editCommentForm = useForm({
        body: '',
    });

    const assignForm = useForm({
        assignee_id: ticket.assignee?.id ? String(ticket.assignee.id) : '',
    });

    useEffect(() => {
        assignForm.setData('assignee_id', ticket.assignee?.id ? String(ticket.assignee.id) : '');
    }, [ticket.assignee?.id]);

    useEffect(() => {
        if (!user) return;
        const echo = getEcho(realtime);
        if (!echo) return;

        const ticketChannelName = `tickets.${ticket.id}`;
        const ticketChannel = echo.private(ticketChannelName);

        ticketChannel.listen('.ticket.changed', (payload: TicketChangedPayload) => {
            if (payload.actor_id === user.id) {
                return;
            }
            if (payload.change_type === 'deleted') {
                toast.warning(payload.summary);
                router.visit('/tickets');
                return;
            }

            router.reload({ only: ['ticket', 'activities', 'allowed_statuses'] });
            toast.info(payload.summary);
        });

        ticketChannel.listen('.comment.posted', (payload: CommentPostedPayload) => {
            if (payload.actor_id === user.id) {
                return;
            }
            router.reload({ only: ['comments', 'activities'] });
            const verb =
                payload.action === 'deleted'
                    ? 'removed a comment on'
                    : payload.action === 'updated'
                      ? 'edited a comment on'
                      : 'replied to';
            toast.info(`${payload.actor_name} ${verb} Ticket #${payload.ticket_id}`);
        });

        // Staff also subscribe to the isolated internal-notes channel and presence channel.
        const staffChannelName = `tickets.${ticket.id}.staff`;
        const presenceChannelName = `tickets.${ticket.id}.presence`;
        const staffChannel = user.is_staff ? echo.private(staffChannelName) : null;

        if (staffChannel) {
            staffChannel.listen('.comment.posted', (payload: CommentPostedPayload) => {
                if (payload.actor_id === user.id) {
                    return;
                }
                router.reload({ only: ['comments', 'activities'] });
                const verb =
                    payload.action === 'deleted'
                        ? 'removed an internal note on'
                        : payload.action === 'updated'
                          ? 'edited an internal note on'
                          : 'added an internal note on';
                toast.info(`${payload.actor_name} ${verb} Ticket #${payload.ticket_id}`);
            });

            echo.join(presenceChannelName)
                .here((members: PresenceMember[]) => {
                    setActiveViewers(members.filter((m) => m.id !== user.id));
                })
                .joining((member: PresenceMember) => {
                    if (member.id === user.id) return;
                    setActiveViewers((prev) => (prev.some((m) => m.id === member.id) ? prev : [...prev, member]));
                })
                .leaving((member: PresenceMember) => {
                    setActiveViewers((prev) => prev.filter((m) => m.id !== member.id));
                });
        }

        return () => {
            ticketChannel.stopListening('.ticket.changed');
            ticketChannel.stopListening('.comment.posted');
            echo.leave(ticketChannelName);
            if (staffChannel) {
                staffChannel.stopListening('.comment.posted');
                echo.leave(staffChannelName);
                echo.leave(presenceChannelName);
                setActiveViewers([]);
            }
        };
    }, [ticket.id, user?.id, user?.is_staff, realtime]);

    const submitComment = (e: FormEvent) => {
        e.preventDefault();
        commentForm.post(`/tickets/${ticket.id}/comments`, {
            preserveScroll: true,
            onSuccess: () => commentForm.reset('body', 'is_internal'),
        });
    };

    const startEditComment = (comment: CommentItem) => {
        setEditingCommentId(comment.id);
        editCommentForm.setData('body', comment.body);
    };

    const saveEditComment = (e: FormEvent, commentId: number) => {
        e.preventDefault();
        editCommentForm.put(`/tickets/${ticket.id}/comments/${commentId}`, {
            preserveScroll: true,
            onSuccess: () => setEditingCommentId(null),
        });
    };

    const handleDeleteTicket = () => {
        setDeletingTicket(true);
        router.delete(`/tickets/${ticket.id}`, {
            onFinish: () => {
                setDeletingTicket(false);
                setDeleteTicketOpen(false);
            },
        });
    };

    const handleDeleteComment = () => {
        if (!commentToDelete) return;
        router.delete(`/tickets/${ticket.id}/comments/${commentToDelete.id}`, {
            preserveScroll: true,
            onFinish: () => setCommentToDelete(null),
        });
    };

    const handleQuickStatusChange = (nextStatus: string) => {
        if (nextStatus === ticket.status) return;
        router.put(
            `/tickets/${ticket.id}`,
            {
                title: ticket.title,
                description: ticket.description,
                status: nextStatus,
                priority: ticket.priority,
                category: ticket.category,
                assignee_id: ticket.assignee?.id ?? null,
            },
            { preserveScroll: true },
        );
    };

    const handleAssignSubmit = (e: FormEvent) => {
        e.preventDefault();
        assignForm.post(`/tickets/${ticket.id}/assign`, { preserveScroll: true });
    };

    const formatActivityDetail = (activity: ActivityItem): string => {
        const meta = activity.metadata ?? {};
        if (activity.action === 'status_changed' && meta.from && meta.to) {
            return `${String(meta.from).replace('_', ' ')} → ${String(meta.to).replace('_', ' ')}`;
        }
        if (activity.action === 'priority_changed' && meta.from && meta.to) {
            return `${meta.from} → ${meta.to}`;
        }
        if (activity.action === 'assigned' && meta.assignee_name) {
            return `Assigned to ${meta.assignee_name}`;
        }
        return activity.action_label;
    };

    return (
        <AppLayout>
            <Head title={`#${ticket.id} ${ticket.title}`} />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                        <Link
                            href="/tickets"
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back to tickets
                        </Link>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-sm font-medium text-muted-foreground">#{ticket.id}</span>
                            <StatusBadge status={ticket.status} label={ticket.status_label} />
                            <PriorityBadge priority={ticket.priority} label={ticket.priority_label} />
                            <span className="rounded-md bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                                {ticket.category_label}
                            </span>
                        </div>
                        <h1 className="text-2xl font-semibold tracking-tight text-foreground">{ticket.title}</h1>
                        <p className="text-xs text-muted-foreground">
                            Opened by <span className="font-medium text-foreground">{ticket.requester.name}</span> ·{' '}
                            {formatDateTime(ticket.created_at)}
                        </p>
                        {activeViewers.length > 0 && (
                            <div
                                data-testid="presence-viewers"
                                className="mt-2 inline-flex flex-wrap items-center gap-2 rounded-lg border border-sky-200/80 bg-sky-50/70 px-3 py-1.5 text-xs text-sky-800 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200"
                            >
                                <Eye className="h-3.5 w-3.5 shrink-0" />
                                <span className="font-medium">Also viewing now:</span>
                                <div className="flex flex-wrap items-center gap-1.5">
                                    {activeViewers.map((viewer) => (
                                        <span
                                            key={viewer.id}
                                            className="inline-flex items-center gap-1 rounded-md bg-card px-2 py-0.5 text-[11px] font-medium text-foreground ring-1 ring-inset ring-border"
                                        >
                                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                                            {viewer.name}
                                            <span className="text-muted-foreground">({viewer.role})</span>
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {can.assign_to_self && ticket.assignee !== null && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => router.post(`/tickets/${ticket.id}/assign-to-me`, {}, { preserveScroll: true })}
                            >
                                <UserCheck className="h-4 w-4" />
                                Claim ticket
                            </Button>
                        )}
                        {can.assign_to_self && ticket.assignee === null && (
                            <Button
                                type="button"
                                onClick={() => router.post(`/tickets/${ticket.id}/assign-to-me`, {}, { preserveScroll: true })}
                            >
                                <UserPlus className="h-4 w-4" />
                                Assign to me
                            </Button>
                        )}
                        {can.update && (
                            <Link href={`/tickets/${ticket.id}/edit`} className={buttonVariants({ variant: 'outline' })}>
                                <Edit3 className="h-4 w-4" />
                                Edit
                            </Link>
                        )}
                        {can.delete && (
                            <Button
                                type="button"
                                variant="destructiveOutline"
                                onClick={() => setDeleteTicketOpen(true)}
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </Button>
                        )}
                    </div>
                </div>

                {/* Main 2-column layout */}
                <div className="grid gap-6 lg:grid-cols-3">
                    <div className="space-y-6 lg:col-span-2">
                        <Card className="p-6">
                            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Description
                            </h2>
                            <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                                {ticket.description}
                            </div>
                        </Card>

                        <section className="space-y-4">
                            <h2 className="text-sm font-semibold text-foreground">
                                Conversation ({comments.length})
                            </h2>

                            {comments.length === 0 ? (
                                <Card className="border-dashed px-6 py-8 text-center text-sm text-muted-foreground">
                                    No comments yet. Start the conversation below.
                                </Card>
                            ) : (
                                <div className="space-y-3">
                                    {comments.map((comment) => (
                                        <article
                                            key={comment.id}
                                            className={`rounded-xl border p-4 shadow-2xs ${
                                                comment.is_internal
                                                    ? 'border-amber-200 bg-amber-50/70 dark:border-amber-800/70 dark:bg-amber-950/35'
                                                    : 'border-border bg-card'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                                                        {getInitials(comment.author.name)}
                                                    </span>
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-sm font-medium text-foreground">
                                                                {comment.author.name}
                                                            </span>
                                                            <RoleBadge
                                                                role={comment.author.role}
                                                                label={comment.author.role_label}
                                                            />
                                                            {comment.is_internal && (
                                                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-900/60 dark:text-amber-200">
                                                                    <Lock className="h-3 w-3" />
                                                                    Internal note
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-muted-foreground">
                                                            {formatDateTime(comment.created_at)}
                                                        </p>
                                                    </div>
                                                </div>

                                                {(comment.can.update || comment.can.delete) && (
                                                    <div className="flex items-center gap-1">
                                                        {comment.can.update && (
                                                            <button
                                                                type="button"
                                                                onClick={() => startEditComment(comment)}
                                                                className="rounded p-1.5 text-muted-foreground transition hover:bg-accent hover:text-foreground"
                                                                aria-label="Edit comment"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                        {comment.can.delete && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setCommentToDelete(comment)}
                                                                className="rounded p-1.5 text-muted-foreground transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                                                                aria-label="Delete comment"
                                                            >
                                                                <Trash2 className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                )}
                                            </div>

                                            {editingCommentId === comment.id ? (
                                                <form
                                                    onSubmit={(e) => saveEditComment(e, comment.id)}
                                                    className="mt-3 space-y-2.5"
                                                >
                                                    <Textarea
                                                        rows={3}
                                                        value={editCommentForm.data.body}
                                                        required
                                                        onChange={(e) => editCommentForm.setData('body', e.target.value)}
                                                    />
                                                    {editCommentForm.errors.body && (
                                                        <p className="text-xs text-rose-600 dark:text-rose-400">
                                                            {editCommentForm.errors.body}
                                                        </p>
                                                    )}
                                                    <div className="flex justify-end gap-2">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            onClick={() => setEditingCommentId(null)}
                                                        >
                                                            Cancel
                                                        </Button>
                                                        <Button
                                                            type="submit"
                                                            size="sm"
                                                            disabled={editCommentForm.processing}
                                                        >
                                                            Save
                                                        </Button>
                                                    </div>
                                                </form>
                                            ) : (
                                                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">
                                                    {comment.body}
                                                </p>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            )}

                            {can.comment && (
                                <Card className="p-4">
                                    <form onSubmit={submitComment}>
                                        <label
                                            htmlFor="comment-body"
                                            className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground"
                                        >
                                            Add reply
                                        </label>
                                        <Textarea
                                            id="comment-body"
                                            rows={3}
                                            value={commentForm.data.body}
                                            required
                                            placeholder={
                                                commentForm.data.is_internal
                                                    ? 'Write an internal note visible only to staff...'
                                                    : 'Write a reply...'
                                            }
                                            onChange={(e) => commentForm.setData('body', e.target.value)}
                                            className="mt-2"
                                        />
                                        {commentForm.errors.body && (
                                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                                {commentForm.errors.body}
                                            </p>
                                        )}
                                        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                            {can.comment_internal ? (
                                                <label className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
                                                    <input
                                                        type="checkbox"
                                                        checked={commentForm.data.is_internal}
                                                        onChange={(e) =>
                                                            commentForm.setData('is_internal', e.target.checked)
                                                        }
                                                        className="h-4 w-4 rounded border-input text-amber-600 focus:ring-amber-600"
                                                    />
                                                    <Lock className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
                                                    Internal note (staff only)
                                                </label>
                                            ) : (
                                                <span />
                                            )}
                                            <Button type="submit" disabled={commentForm.processing}>
                                                <Send className="h-3.5 w-3.5" />
                                                {commentForm.data.is_internal ? 'Add internal note' : 'Post reply'}
                                            </Button>
                                        </div>
                                    </form>
                                </Card>
                            )}
                        </section>
                    </div>

                    {/* Right Sidebar */}
                    <aside className="space-y-5">
                        {can.update && (
                            <Card className="p-5">
                                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Workflow Status
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    Only valid state machine transitions are selectable.
                                </p>
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {allowed_statuses.map((opt) => {
                                        const isCurrent = opt.value === ticket.status;
                                        return (
                                            <Button
                                                key={opt.value}
                                                type="button"
                                                size="sm"
                                                variant={isCurrent ? 'default' : 'outline'}
                                                disabled={isCurrent}
                                                aria-current={isCurrent ? 'true' : undefined}
                                                className={isCurrent ? 'disabled:opacity-100' : undefined}
                                                onClick={() => handleQuickStatusChange(opt.value)}
                                            >
                                                {opt.label}
                                            </Button>
                                        );
                                    })}
                                </div>
                            </Card>
                        )}

                        {can.assign_to_other && (
                            <Card className="p-5">
                                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Assign Technician
                                </h2>
                                <form onSubmit={handleAssignSubmit} className="mt-3 space-y-2.5">
                                    <Select
                                        aria-label="Select assignee"
                                        value={assignForm.data.assignee_id}
                                        onChange={(e) => assignForm.setData('assignee_id', e.target.value)}
                                        className="w-full"
                                    >
                                        <option value="">Unassigned</option>
                                        {staff.map((member) => (
                                            <option key={member.id} value={member.id}>
                                                {member.name} ({member.role})
                                            </option>
                                        ))}
                                    </Select>
                                    {assignForm.errors.assignee_id && (
                                        <p className="text-xs text-rose-600 dark:text-rose-400">
                                            {assignForm.errors.assignee_id}
                                        </p>
                                    )}
                                    <Button
                                        type="submit"
                                        variant="secondary"
                                        size="sm"
                                        disabled={assignForm.processing}
                                        className="w-full"
                                    >
                                        Update assignment
                                    </Button>
                                </form>
                            </Card>
                        )}

                        <Card className="p-5">
                            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                Details
                            </h2>
                            <dl className="mt-3 space-y-3 text-sm">
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-muted-foreground">SLA Status</dt>
                                    <dd>
                                        <SlaBadge
                                            status={ticket.status}
                                            isOverdue={ticket.is_overdue}
                                            slaDueAt={ticket.sla_due_at}
                                        />
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-muted-foreground">Requester</dt>
                                    <dd className="font-medium text-foreground">{ticket.requester.name}</dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-muted-foreground">Assignee</dt>
                                    <dd className="font-medium text-foreground">
                                        {ticket.assignee?.name ?? (
                                            <span className="font-normal italic text-muted-foreground">Unassigned</span>
                                        )}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-muted-foreground">SLA Deadline</dt>
                                    <dd className="text-xs text-muted-foreground">{formatDateTime(ticket.sla_due_at)}</dd>
                                </div>
                                {ticket.closed_at && (
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-muted-foreground">Closed At</dt>
                                        <dd className="text-xs text-muted-foreground">
                                            {formatDateTime(ticket.closed_at)}
                                        </dd>
                                    </div>
                                )}
                            </dl>
                        </Card>

                        <Card className="p-5">
                            <div className="flex items-center gap-2">
                                <History className="h-4 w-4 text-muted-foreground" />
                                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                                    Audit Timeline
                                </h2>
                            </div>
                            <ol className="mt-3.5 space-y-3 border-l border-border pl-3.5">
                                {activities.map((activity) => (
                                    <li key={activity.id} className="relative text-xs">
                                        <span className="absolute top-1 -left-[18px] h-2 w-2 rounded-full bg-muted-foreground/50 ring-2 ring-card" />
                                        <p className="font-medium text-foreground">{formatActivityDetail(activity)}</p>
                                        <p className="mt-0.5 text-muted-foreground">
                                            {activity.actor_name} · {formatRelativeTime(activity.created_at)}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </Card>
                    </aside>
                </div>
            </div>

            <ConfirmModal
                open={deleteTicketOpen}
                title={`Delete Ticket #${ticket.id}?`}
                description="This will permanently remove the ticket, its comments, and its activity history."
                confirmLabel="Delete ticket"
                processing={deletingTicket}
                onConfirm={handleDeleteTicket}
                onClose={() => setDeleteTicketOpen(false)}
            />

            <ConfirmModal
                open={commentToDelete !== null}
                title="Delete comment?"
                description="This comment will be permanently deleted from the conversation."
                confirmLabel="Delete comment"
                onConfirm={handleDeleteComment}
                onClose={() => setCommentToDelete(null)}
            />
        </AppLayout>
    );
}
