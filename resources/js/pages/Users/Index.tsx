import { Head, router, useForm } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { RoleBadge } from '@/components/Badges';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/form';
import { AppLayout } from '@/layouts/AppLayout';
import { getInitials } from '@/lib/format';
import type { SelectOption, UserItem } from '@/types';

interface UsersIndexProps {
    users: UserItem[];
    roles: SelectOption[];
}

export default function UsersIndex({ users, roles }: UsersIndexProps) {
    const [showCreateModal, setShowCreateModal] = useState(false);

    const createForm = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
        role: 'technician',
    });

    const handleRoleChange = (userId: number, role: string) => {
        router.patch(`/users/${userId}/role`, { role }, { preserveScroll: true });
    };

    const submitCreate = (e: FormEvent) => {
        e.preventDefault();
        createForm.post('/users', {
            preserveScroll: true,
            onSuccess: () => {
                createForm.reset();
                setShowCreateModal(false);
            },
        });
    };

    return (
        <AppLayout>
            <Head title="Team & Users" />

            <div className="space-y-6">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Team &amp; Users</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Provision technician/admin accounts and manage role-based permissions safely.
                        </p>
                    </div>
                    <Button type="button" onClick={() => setShowCreateModal(true)}>
                        <UserPlus className="h-4 w-4" />
                        Add user
                    </Button>
                </div>

                <Card className="overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-border text-left text-sm">
                            <thead className="bg-muted/60 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                <tr>
                                    <th className="px-6 py-3">User</th>
                                    <th className="px-6 py-3">Role</th>
                                    <th className="px-6 py-3 text-right">Requested</th>
                                    <th className="px-6 py-3 text-right">Assigned</th>
                                    <th className="px-6 py-3 text-right">Change Role</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-border">
                                {users.map((user) => (
                                    <tr key={user.id}>
                                        <td className="px-6 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                                                    {getInitials(user.name)}
                                                </span>
                                                <div>
                                                    <div className="font-medium text-foreground">{user.name}</div>
                                                    <div className="text-xs text-muted-foreground">{user.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-3.5">
                                            <RoleBadge role={user.role} label={user.role_label} />
                                        </td>
                                        <td className="px-6 py-3.5 text-right tabular-nums text-muted-foreground">
                                            {user.requested_tickets_count}
                                        </td>
                                        <td className="px-6 py-3.5 text-right tabular-nums text-muted-foreground">
                                            {user.assigned_tickets_count}
                                        </td>
                                        <td className="px-6 py-3.5 text-right">
                                            {user.can_update_role ? (
                                                <Select
                                                    aria-label={`Change role for ${user.name}`}
                                                    value={user.role}
                                                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                                                    className="ml-auto h-8 text-xs"
                                                >
                                                    {roles.map((r) => (
                                                        <option key={r.value} value={r.value}>
                                                            {r.label}
                                                        </option>
                                                    ))}
                                                </Select>
                                            ) : (
                                                <span className="text-xs italic text-muted-foreground">
                                                    Current account
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>

            <Dialog
                open={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                title="Create user account"
                description="Provision a new client, technician, or administrator account."
            >
                <form onSubmit={submitCreate} className="space-y-4">
                    <div>
                        <Label htmlFor="new-user-name">Full name</Label>
                        <Input
                            id="new-user-name"
                            type="text"
                            value={createForm.data.name}
                            required
                            onChange={(e) => createForm.setData('name', e.target.value)}
                            className="mt-1"
                        />
                        {createForm.errors.name && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{createForm.errors.name}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="new-user-email">Email</Label>
                        <Input
                            id="new-user-email"
                            type="email"
                            value={createForm.data.email}
                            required
                            onChange={(e) => createForm.setData('email', e.target.value)}
                            className="mt-1"
                        />
                        {createForm.errors.email && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{createForm.errors.email}</p>
                        )}
                    </div>

                    <div>
                        <Label htmlFor="new-user-role">Role</Label>
                        <Select
                            id="new-user-role"
                            value={createForm.data.role}
                            onChange={(e) => createForm.setData('role', e.target.value)}
                            className="mt-1 w-full"
                        >
                            {roles.map((r) => (
                                <option key={r.value} value={r.value}>
                                    {r.label}
                                </option>
                            ))}
                        </Select>
                        {createForm.errors.role && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{createForm.errors.role}</p>
                        )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                            <Label htmlFor="new-user-password">Password</Label>
                            <Input
                                id="new-user-password"
                                type="password"
                                value={createForm.data.password}
                                required
                                onChange={(e) => createForm.setData('password', e.target.value)}
                                className="mt-1"
                            />
                            {createForm.errors.password && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {createForm.errors.password}
                                </p>
                            )}
                        </div>
                        <div>
                            <Label htmlFor="new-user-password-confirm">Confirm</Label>
                            <Input
                                id="new-user-password-confirm"
                                type="password"
                                value={createForm.data.password_confirmation}
                                required
                                onChange={(e) => createForm.setData('password_confirmation', e.target.value)}
                                className="mt-1"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={createForm.processing}>
                            {createForm.processing ? 'Creating...' : 'Create account'}
                        </Button>
                    </div>
                </form>
            </Dialog>
        </AppLayout>
    );
}
