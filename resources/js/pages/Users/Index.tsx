import { Head, router, useForm } from '@inertiajs/react';
import { UserPlus, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { RoleBadge } from '@/components/Badges';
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
                        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Team &amp; Users</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            Provision technician/admin accounts and manage role-based permissions safely.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowCreateModal(true)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
                    >
                        <UserPlus className="h-4 w-4" />
                        Add user
                    </button>
                </div>

                <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                            <thead className="bg-slate-50 text-xs font-medium uppercase tracking-wider text-slate-500">
                                <tr>
                                    <th className="px-6 py-3">User</th>
                                    <th className="px-6 py-3">Role</th>
                                    <th className="px-6 py-3 text-right">Requested</th>
                                    <th className="px-6 py-3 text-right">Assigned</th>
                                    <th className="px-6 py-3 text-right">Change Role</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {users.map((user) => (
                                    <tr key={user.id}>
                                        <td className="px-6 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                                                    {getInitials(user.name)}
                                                </span>
                                                <div>
                                                    <div className="font-medium text-slate-900">{user.name}</div>
                                                    <div className="text-xs text-slate-500">{user.email}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-3.5">
                                            <RoleBadge role={user.role} label={user.role_label} />
                                        </td>
                                        <td className="px-6 py-3.5 text-right tabular-nums text-slate-600">
                                            {user.requested_tickets_count}
                                        </td>
                                        <td className="px-6 py-3.5 text-right tabular-nums text-slate-600">
                                            {user.assigned_tickets_count}
                                        </td>
                                        <td className="px-6 py-3.5 text-right">
                                            {user.can_update_role ? (
                                                <select
                                                    aria-label={`Change role for ${user.name}`}
                                                    value={user.role}
                                                    onChange={(e) => handleRoleChange(user.id, e.target.value)}
                                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
                                                >
                                                    {roles.map((r) => (
                                                        <option key={r.value} value={r.value}>
                                                            {r.label}
                                                        </option>
                                                    ))}
                                                </select>
                                            ) : (
                                                <span className="text-xs italic text-slate-400">Current account</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showCreateModal && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[2px]"
                    role="dialog"
                    aria-modal="true"
                >
                    <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-semibold text-slate-900">Create user account</h2>
                            <button
                                type="button"
                                onClick={() => setShowCreateModal(false)}
                                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                                aria-label="Close"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form onSubmit={submitCreate} className="mt-4 space-y-4">
                            <div>
                                <label htmlFor="new-user-name" className="block text-sm font-medium text-slate-700">
                                    Full name
                                </label>
                                <input
                                    id="new-user-name"
                                    type="text"
                                    value={createForm.data.name}
                                    required
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                                />
                                {createForm.errors.name && (
                                    <p className="mt-1 text-xs text-rose-600">{createForm.errors.name}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new-user-email" className="block text-sm font-medium text-slate-700">
                                    Email
                                </label>
                                <input
                                    id="new-user-email"
                                    type="email"
                                    value={createForm.data.email}
                                    required
                                    onChange={(e) => createForm.setData('email', e.target.value)}
                                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                                />
                                {createForm.errors.email && (
                                    <p className="mt-1 text-xs text-rose-600">{createForm.errors.email}</p>
                                )}
                            </div>

                            <div>
                                <label htmlFor="new-user-role" className="block text-sm font-medium text-slate-700">
                                    Role
                                </label>
                                <select
                                    id="new-user-role"
                                    value={createForm.data.role}
                                    onChange={(e) => createForm.setData('role', e.target.value)}
                                    className="mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                                >
                                    {roles.map((r) => (
                                        <option key={r.value} value={r.value}>
                                            {r.label}
                                        </option>
                                    ))}
                                </select>
                                {createForm.errors.role && (
                                    <p className="mt-1 text-xs text-rose-600">{createForm.errors.role}</p>
                                )}
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="new-user-password"
                                        className="block text-sm font-medium text-slate-700"
                                    >
                                        Password
                                    </label>
                                    <input
                                        id="new-user-password"
                                        type="password"
                                        value={createForm.data.password}
                                        required
                                        onChange={(e) => createForm.setData('password', e.target.value)}
                                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                                    />
                                    {createForm.errors.password && (
                                        <p className="mt-1 text-xs text-rose-600">{createForm.errors.password}</p>
                                    )}
                                </div>
                                <div>
                                    <label
                                        htmlFor="new-user-password-confirm"
                                        className="block text-sm font-medium text-slate-700"
                                    >
                                        Confirm
                                    </label>
                                    <input
                                        id="new-user-password-confirm"
                                        type="password"
                                        value={createForm.data.password_confirmation}
                                        required
                                        onChange={(e) => createForm.setData('password_confirmation', e.target.value)}
                                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="rounded-lg bg-slate-900 px-3.5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
                                >
                                    {createForm.processing ? 'Creating...' : 'Create account'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
