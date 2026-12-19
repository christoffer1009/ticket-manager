import { Head, Link, useForm, usePage } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import type { FormEvent } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label, Select, Textarea } from '@/components/ui/form';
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
                        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                    >
                        <ArrowLeft className="h-4 w-4" />
                        Back to tickets
                    </Link>
                    <h1 className="mt-2 text-2xl font-semibold tracking-tight text-foreground">Open a new ticket</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Describe the issue clearly so the support team can triage and resolve it within SLA.
                    </p>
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
                                autoFocus
                                placeholder="e.g., Unable to export Q4 invoice PDF"
                                onChange={(e) => setData('title', e.target.value)}
                                className="mt-1"
                            />
                            {errors.title && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.title}</p>}
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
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
                                            {opt.label} ({opt.sla_hours}h SLA)
                                        </option>
                                    ))}
                                </Select>
                                {selectedPriority?.sla_hours && (
                                    <p className="mt-1 text-xs text-muted-foreground">
                                        Target resolution window: {selectedPriority.sla_hours} hours.
                                    </p>
                                )}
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

                        {isAdmin && options.staff.length > 0 && (
                            <div>
                                <Label htmlFor="assignee_id">Assign to staff (optional)</Label>
                                <Select
                                    id="assignee_id"
                                    value={data.assignee_id}
                                    onChange={(e) => setData('assignee_id', e.target.value)}
                                    className="mt-1 w-full"
                                >
                                    <option value="">Leave unassigned</option>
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
                                placeholder="Include steps to reproduce, expected vs. actual behavior, and any relevant context..."
                                onChange={(e) => setData('description', e.target.value)}
                                className="mt-1"
                            />
                            {errors.description && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.description}</p>
                            )}
                        </div>

                        <div className="flex items-center justify-end gap-2.5 border-t border-border pt-4">
                            <Link href="/tickets" className={buttonVariants({ variant: 'outline' })}>
                                Cancel
                            </Link>
                            <Button type="submit" disabled={processing}>
                                {processing ? 'Creating...' : 'Create ticket'}
                            </Button>
                        </div>
                    </form>
                </Card>
            </div>
        </AppLayout>
    );
}
