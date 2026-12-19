import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { FormEvent } from 'react';
import { AppLayout } from '@/layouts/AppLayout';
import type { SelectOption, SharedProps, StaffOption } from '@/types';

interface CreateTicketProps {
    options: {
        priorities: SelectOption[];
        categories: SelectOption[];
        staff: StaffOption[];
    };
}

export default function TicketsCreate({ options }: CreateTicketProps) {
    const { auth } = usePage<SharedProps>().props;
    const isAdmin = auth.user?.is_admin ?? false;

    const { data, setData, post, processing, errors } = useForm({
        title: '',
        description: '',
        priority: 'medium',
        category: 'bug',
        assignee_id: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/tickets');
    };

    const selectedPriority = options.priorities.find((p) => p.value === data.priority);

    return (
        <AppLayout>
            <Head title="New Ticket" />

            <div className="mx-auto max-w-2xl space-y-6">
                <div>
                    <Link
                        href="/tickets"
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-slate-900"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to tickets
                    </Link>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">Open a new ticket</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Describe the issue clearly so the support team can triage and resolve it within SLA.
                    </p>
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
                            autoFocus
                            placeholder="e.g., Unable to export Q4 invoice PDF"
                            onChange={(e) => setData('title', e.target.value)}
                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                        />
                        {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title}</p>}
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <label htmlFor="priority" className="block text-sm font-medium text-slate-700">
                                Priority
                            </label>
                            <select
                                id="priority"
                                value={data.priority}
                                onChange={(e) => setData('priority', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                            >
                                {options.priorities.map((opt) => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label} ({opt.sla_hours}h SLA)
                                    </option>
                                ))}
                            </select>
                            {selectedPriority?.sla_hours && (
                                <p className="mt-1 text-xs text-slate-500">
                                    Target resolution window: {selectedPriority.sla_hours} hours.
                                </p>
                            )}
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
                                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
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

                    {isAdmin && options.staff.length > 0 && (
                        <div>
                            <label htmlFor="assignee_id" className="block text-sm font-medium text-slate-700">
                                Assign to staff (optional)
                            </label>
                            <select
                                id="assignee_id"
                                value={data.assignee_id}
                                onChange={(e) => setData('assignee_id', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                            >
                                <option value="">Leave unassigned</option>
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
                            placeholder="Include steps to reproduce, expected vs. actual behavior, and any relevant context..."
                            onChange={(e) => setData('description', e.target.value)}
                            className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                        />
                        {errors.description && <p className="mt-1 text-xs text-rose-600">{errors.description}</p>}
                    </div>

                    <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                        <Link
                            href="/tickets"
                            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                        >
                            Cancel
                        </Link>
                        <button
                            type="submit"
                            disabled={processing}
                            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                        >
                            {processing ? 'Creating...' : 'Create ticket'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
