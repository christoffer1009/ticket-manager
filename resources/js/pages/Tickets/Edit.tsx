import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { FormEvent } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/form';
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
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to ticket #{ticket.id}
                    </Link>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
                        Edit Ticket #{ticket.id}
                    </h1>
                </div>

                <Card className="p-6">
                    <form onSubmit={submit} className="space-y-5">
                        <div>
                            <Label htmlFor="title">Title</Label>
                            <Input
                                id="title"
                                type="text"
                                value={data.title}
                                required
                                onChange={(e) => setData('title', e.target.value)}
                                className="mt-1"
                            />
                            {errors.title && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.title}</p>}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div>
                                <Label htmlFor="status">Status</Label>
                                <Select
                                    id="status"
                                    value={data.status}
                                    onChange={(e) => setData('status', e.target.value)}
                                    className="mt-1 w-full"
                                >
                                    {options.statuses.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </Select>
                                {errors.status && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.status}</p>
                                )}
                            </div>

                            <div>
                                <Label htmlFor="priority">Priority</Label>
                                <Select
                                    id="priority"
                                    value={data.priority}
                                    onChange={(e) => setData('priority', e.target.value)}
                                    className="mt-1 w-full"
                                >
                                    {options.priorities.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </Select>
                                {errors.priority && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.priority}</p>
                                )}
                            </div>

                            <div>
                                <Label htmlFor="category">Category</Label>
                                <Select
                                    id="category"
                                    value={data.category}
                                    onChange={(e) => setData('category', e.target.value)}
                                    className="mt-1 w-full"
                                >
                                    {options.categories.map((opt) => (
                                        <option key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </option>
                                    ))}
                                </Select>
                                {errors.category && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.category}</p>
                                )}
                            </div>
                        </div>

                        {isAdmin && (
                            <div>
                                <Label htmlFor="assignee_id">Assignee</Label>
                                <Select
                                    id="assignee_id"
                                    value={data.assignee_id}
                                    onChange={(e) => setData('assignee_id', e.target.value)}
                                    className="mt-1 w-full"
                                >
                                    <option value="">Unassigned</option>
                                    {options.staff.map((member) => (
                                        <option key={member.id} value={member.id}>
                                            {member.name} ({member.role})
                                        </option>
                                    ))}
                                </Select>
                                {errors.assignee_id && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.assignee_id}</p>
                                )}
                            </div>
                        )}

                        <div>
                            <Label htmlFor="description">Description</Label>
                            <Textarea
                                id="description"
                                rows={6}
                                value={data.description}
                                required
                                onChange={(e) => setData('description', e.target.value)}
                                className="mt-1"
                            />
                            {errors.description && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.description}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                            <Link href={`/tickets/${ticket.id}`} className={buttonVariants({ variant: 'outline' })}>
                                Cancel
                            </Link>
                            <Button type="submit" disabled={processing}>
                                {processing ? 'Saving...' : 'Save changes'}
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </AppLayout>
    );
}
