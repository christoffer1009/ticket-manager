import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { FormEvent } from 'react';
import { AppLayout } from '@/layouts/AppLayout';
import type { SelectOption, SharedProps, StaffOption } from '@/types';

interface TicketEditProps {
    ticket: {
        id: number;
        title: string;
        description: string;
        status: string;
        priority: string;
        category: string;
        assignee_id: number | null;
    };
    options: {
        statuses: SelectOption[];
        priorities: SelectOption[];
        categories: SelectOption[];
        staff: StaffOption[];
    };
}

export default function TicketsEdit({ ticket, options }: TicketEditProps) {
    const { auth } = usePage<SharedProps>().props;
    const isAdmin = auth.user?.is_admin ?? false;

    const { data, setData, put, processing, errors } = useForm({
        title: ticket.title,
        description: ticket.description,
        status: ticket.status,
        priority: ticket.priority,
        category: ticket.category,
        assignee_id: ticket.assignee_id ? String(ticket.assignee_id) : '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put(`/tickets/${ticket.id}`);
    };

    return (
        <AppLayout>
            <Head title={`Edit Ticket #${ticket.id}`} />

            <div className="mx-auto max-w-2xl space-y-6">
                <div>
                    <Link
                        href={`/tickets/${ticket.id}`}
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to ticket #{ticket.id}
                    </Link>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                        Edit Ticket #{ticket.id}
                    </h1>
                </div>

                <form
                    onSubmit={submit}
                    className="space-y-5 rounded-xl border border-slate-200/90 bg-white p-6 shadow-2xs"
                >
                    <div>
                        <label htmlFor="title" className="block text-sm font-medium text-slate-700">
                            Title
                        </label>
                        <input
                            id="title"
                            type="text"
                            value={data.title}
                            required
                            onChange={(e) => setData('title', e.target.value)}
                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                        />
                        {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3">
                        <div>
                            <label htmlFor="status" className="block text-sm font-medium text-slate-700">
                                Status
                            </label>
                            <select
                                id="status"
                                value={data.status}
                                onChange={(e) => setData('status', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                            >
                                {options.statuses.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                            {errors.status && <p className="mt-1 text-xs text-rose-600">{errors.status}</p>}
                        </div>

                        <div>
                            <label htmlFor="priority" className="block text-sm font-medium text-slate-700">
                                Priority
                            </label>
                            <select
                                id="priority"
                                value={data.priority}
                                onChange={(e) => setData('priority', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                            >
                                {options.priorities.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                            {errors.priority && <p className="mt-1 text-xs text-rose-600">{errors.priority}</p>}
                        </div>

                        <div>
                            <label htmlFor="category" className="block text-sm font-medium text-slate-700">
                                Category
                            </label>
                            <select
                                id="category"
                                value={data.category}
                                onChange={(e) => setData('category', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                            >
                                {options.categories.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                            {errors.category && <p className="mt-1 text-xs text-rose-600">{errors.category}</p>}
                        </div>
                    </div>

                    {isAdmin && (
                        <div>
                            <label htmlFor="assignee_id" className="block text-sm font-medium text-slate-700">
                                Assignee
                            </label>
                            <select
                                id="assignee_id"
                                value={data.assignee_id}
                                onChange={(e) => setData('assignee_id', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                            >
                                <option value="">Unassigned</option>
                                {options.staff.map((member) => (
                                    <option key={member.id} value={member.id}>
                                        {member.name} ({member.role})
                                    </option>
                                ))}
                            </select>
                            {errors.assignee_id && <p className="mt-1 text-xs text-rose-600">{errors.assignee_id}</p>}
                        </div>
                    )}

                    <div>
                        <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                            Description
                        </label>
                        <textarea
                            id="description"
                            rows={6}
                            value={data.description}
                            required
                            onChange={(e) => setData('description', e.target.value)}
                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                        />
                        {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                        <Link
                            href={`/tickets/${ticket.id}`}
                            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                        >
                            {processing ? 'Saving...' : 'Save changes'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
