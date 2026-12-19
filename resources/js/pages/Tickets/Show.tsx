import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Edit3,
    History,
    Lock,
    Pencil,
    Send,
    Trash2,
    UserCheck,
    UserPlus,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { PriorityBadge, RoleBadge, SlaBadge, StatusBadge } from '@/components/Badges';
import { ConfirmModal } from '@/components/ConfirmModal';
import { AppLayout } from '@/layouts/AppLayout';
import { formatDateTime, formatRelativeTime, getInitials } from '@/lib/format';
import type { ActivityItem, CommentItem, SelectOption, StaffOption, TicketDetail } from '@/types';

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
    const [deleteTicketOpen, setDeleteTicketOpen] = useState(false);
    const [deletingTicket, setDeletingTicket] = useState(false);
    const [commentToDelete, setCommentToDelete] = useState<CommentItem | null>(null);
    const [editingCommentId, setEditingCommentId] = useState<number | null>(null);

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
                            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
                        >
                            <ArrowLeft className="h-4 w-4" />
                            Back to tickets
                        </Link>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <span className="font-mono text-sm font-medium text-slate-400">#{ticket.id}</span>
                            <StatusBadge status={ticket.status} label={ticket.status_label} />
                            <PriorityBadge priority={ticket.priority} label={ticket.priority_label} />
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                                {ticket.category_label}
                            </span>
                        </div>
                        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{ticket.title}</h1>
                        <p className="text-xs text-slate-500">
                            Opened by <span className="font-medium text-slate-700">{ticket.requester.name}</span> ·{' '}
                            {formatDateTime(ticket.created_at)}
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        {can.assign_to_self && ticket.assignee?.id !== undefined && (
                            <button
                                type="button"
                                onClick={() => router.post(`/tickets/${ticket.id}/assign-to-me`, {}, { preserveScroll: true })}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                <UserCheck className="h-4 w-4" />
                                Claim ticket
                            </button>
                        )}
                        {can.assign_to_self && ticket.assignee === null && (
                            <button
                                type="button"
                                onClick={() => router.post(`/tickets/${ticket.id}/assign-to-me`, {}, { preserveScroll: true })}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
                            >
                                <UserPlus className="h-4 w-4" />
                                Assign to me
                            </button>
                        )}
                        {can.update && (
                            <Link
                                href={`/tickets/${ticket.id}/edit`}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50"
                            >
                                <Edit3 className="h-4 w-4" />
                                Edit
                            </Link>
                        )}
                        {can.delete && (
                            <button
                                type="button"
                                onClick={() => setDeleteTicketOpen(true)}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-2 text-sm font-medium text-rose-600 shadow-2xs transition hover:bg-rose-50"
                            >
                                <Trash2 className="h-4 w-4" />
                                Delete
                            </button>
                        )}
                    </div>
                </div>

                {/* Main 2-column layout */}
                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Left: Description + Discussion */}
                    <div className="space-y-6 lg:col-span-2">
                        <section className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs">
                            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Description
                            </h2>
                            <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                                {ticket.description}
                            </div>
                        </section>

                        <section className="space-y-4">
                            <div className="flex items-center justify-between">
                                <h2 className="text-sm font-semibold text-slate-900">
                                    Conversation ({comments.length})
                                </h2>
                            </div>

                            {comments.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 bg-white/70 px-6 py-8 text-center text-sm text-slate-500">
                                    No comments yet. Start the conversation below.
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {comments.map((comment) => (
                                        <article
                                            key={comment.id}
                                            className={`rounded-xl border p-4 shadow-2xs ${
                                                comment.is_internal
                                                    ? 'border-amber-200 bg-amber-50/60'
                                                    : 'border-slate-200/90 bg-white'
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                                                        {getInitials(comment.author.name)}
                                                    </span>
                                                    <div>
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <span className="text-sm font-medium text-slate-900">
                                                                {comment.author.name}
                                                            </span>
                                                            <RoleBadge
                                                                role={comment.author.role}
                                                                label={comment.author.role_label}
                                                            />
                                                            {comment.is_internal && (
                                                                <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                                                                    <Lock className="h-3 w-3" />
                                                                    Internal note
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-xs text-slate-400">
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
                                                                className="rounded p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                                                                aria-label="Edit comment"
                                                            >
                                                                <Pencil className="h-3.5 w-3.5" />
                                                            </button>
                                                        )}
                                                        {comment.can.delete && (
                                                            <button
                                                                type="button"
                                                                onClick={() => setCommentToDelete(comment)}
                                                                className="rounded p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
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
                                                    <textarea
                                                        rows={3}
                                                        value={editCommentForm.data.body}
                                                        required
                                                        onChange={(e) => editCommentForm.setData('body', e.target.value)}
                                                        className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                                                    />
                                                    {editCommentForm.errors.body && (
                                                        <p className="text-xs text-rose-600">
                                                            {editCommentForm.errors.body}
                                                        </p>
                                                    )}
                                                    <div className="flex justify-end gap-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingCommentId(null)}
                                                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
                                                        >
                                                            Cancel
                                                        </button>
                                                        <button
                                                            type="submit"
                                                            disabled={editCommentForm.processing}
                                                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                                                        >
                                                            Save
                                                        </button>
                                                    </div>
                                                </form>
                                            ) : (
                                                <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                                                    {comment.body}
                                                </p>
                                            )}
                                        </article>
                                    ))}
                                </div>
                            )}

                            {can.comment && (
                                <form
                                    onSubmit={submitComment}
                                    className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs"
                                >
                                    <label htmlFor="comment-body" className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                                        Add reply
                                    </label>
                                    <textarea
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
                                        className="mt-2 block w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                                    />
                                    {commentForm.errors.body && (
                                        <p className="mt-1 text-xs text-rose-600">{commentForm.errors.body}</p>
                                    )}
                                    <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                        {can.comment_internal ? (
                                            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600">
                                                <input
                                                    type="checkbox"
                                                    checked={commentForm.data.is_internal}
                                                    onChange={(e) => commentForm.setData('is_internal', e.target.checked)}
                                                    className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-600"
                                                />
                                                <Lock className="h-3.5 w-3.5 text-amber-600" />
                                                Internal note (staff only)
                                            </label>
                                        ) : (
                                            <span />
                                        )}
                                        <button
                                            type="submit"
                                            disabled={commentForm.processing}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                                        >
                                            <Send className="h-3.5 w-3.5" />
                                            {commentForm.data.is_internal ? 'Add internal note' : 'Post reply'}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </section>
                    </div>

                    {/* Right Sidebar: Workflow, Assignment, SLA & Audit Log */}
                    <aside className="space-y-5">
                        {/* Quick Status Transition */}
                        {can.update && (
                            <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Workflow Status
                                </h2>
                                <p className="mt-1 text-xs text-slate-400">
                                    Only valid state machine transitions are selectable.
                                </p>
                                <div className="mt-3 flex flex-wrap gap-1.5">
                                    {allowed_statuses.map((opt) => {
                                        const isCurrent = opt.value === ticket.status;
                                        return (
                                            <button
                                                key={opt.value}
                                                type="button"
                                                disabled={isCurrent}
                                                onClick={() => handleQuickStatusChange(opt.value)}
                                                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                                                    isCurrent
                                                        ? 'bg-slate-900 text-white'
                                                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        {/* Admin Assignment Widget */}
                        {can.assign_to_other && (
                            <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Assign Technician
                                </h2>
                                <form onSubmit={handleAssignSubmit} className="mt-3 space-y-2.5">
                                    <select
                                        aria-label="Select assignee"
                                        value={assignForm.data.assignee_id}
                                        onChange={(e) => assignForm.setData('assignee_id', e.target.value)}
                                        className="block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                                    >
                                        <option value="">Unassigned</option>
                                        {staff.map((member) => (
                                            <option key={member.id} value={member.id}>
                                                {member.name} ({member.role})
                                            </option>
                                        ))}
                                    </select>
                                    {assignForm.errors.assignee_id && (
                                        <p className="text-xs text-rose-600">{assignForm.errors.assignee_id}</p>
                                    )}
                                    <button
                                        type="submit"
                                        disabled={assignForm.processing}
                                        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-100 disabled:opacity-60"
                                    >
                                        Update assignment
                                    </button>
                                </form>
                            </section>
                        )}

                        {/* Details & SLA */}
                        <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Details</h2>
                            <dl className="mt-3 space-y-3 text-sm">
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">SLA Status</dt>
                                    <dd>
                                        <SlaBadge
                                            status={ticket.status}
                                            isOverdue={ticket.is_overdue}
                                            slaDueAt={ticket.sla_due_at}
                                        />
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">Requester</dt>
                                    <dd className="font-medium text-slate-900">{ticket.requester.name}</dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">Assignee</dt>
                                    <dd className="font-medium text-slate-900">
                                        {ticket.assignee?.name ?? (
                                            <span className="font-normal italic text-slate-400">Unassigned</span>
                                        )}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between gap-2">
                                    <dt className="text-slate-500">SLA Deadline</dt>
                                    <dd className="text-xs text-slate-600">{formatDateTime(ticket.sla_due_at)}</dd>
                                </div>
                                {ticket.closed_at && (
                                    <div className="flex items-center justify-between gap-2">
                                        <dt className="text-slate-500">Closed At</dt>
                                        <dd className="text-xs text-slate-600">{formatDateTime(ticket.closed_at)}</dd>
                                    </div>
                                )}
                            </dl>
                        </section>

                        {/* Append-only Audit Trail */}
                        <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                            <div className="flex items-center gap-2">
                                <History className="h-4 w-4 text-slate-400" />
                                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Audit Timeline
                                </h2>
                            </div>
                            <ol className="mt-3.5 space-y-3 border-l border-slate-200 pl-3.5">
                                {activities.map((activity) => (
                                    <li key={activity.id} className="relative text-xs">
                                        <span className="absolute top-1 -left-[18px] h-2 w-2 rounded-full bg-slate-300 ring-2 ring-white" />
                                        <p className="font-medium text-slate-800">{formatActivityDetail(activity)}</p>
                                        <p className="mt-0.5 text-slate-400">
                                            {activity.actor_name} · {formatRelativeTime(activity.created_at)}
                                        </p>
                                    </li>
                                ))}
                            </ol>
                        </section>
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
