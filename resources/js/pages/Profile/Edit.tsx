import { Head, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { RoleBadge } from '@/components/Badges';
import { AppLayout } from '@/layouts/AppLayout';
import type { SharedProps } from '@/types';

export default function ProfileEdit() {
    const { auth } = usePage<SharedProps>().props;
    const user = auth.user!;

    const profileForm = useForm({
        name: user.name,
        email: user.email,
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const deleteForm = useForm({
        password: '',
    });

    const [confirmingDelete, setConfirmingDelete] = useState(false);

    const submitProfile = (e: FormEvent) => {
        e.preventDefault();
        profileForm.patch('/profile');
    };

    const submitPassword = (e: FormEvent) => {
        e.preventDefault();
        passwordForm.put('/password', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    const submitDelete = (e: FormEvent) => {
        e.preventDefault();
        deleteForm.delete('/profile', {
            preserveScroll: true,
            onFinish: () => deleteForm.reset(),
        });
    };

    return (
        <AppLayout>
            <Head title="Profile Settings" />

            <div className="mx-auto max-w-2xl space-y-6">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-xl font-semibold tracking-tight text-slate-900">Profile Settings</h1>
                        <p className="mt-1 text-sm text-slate-500">Manage your account information and credentials.</p>
                    </div>
                    <RoleBadge role={user.role} label={user.role_label} />
                </div>

                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
                    <h2 className="text-base font-semibold text-slate-900">Account information</h2>
                    <form onSubmit={submitProfile} className="mt-4 space-y-4">
                        <div>
                            <label htmlFor="profile-name" className="block text-sm font-medium text-slate-700">
                                Name
                            </label>
                            <input
                                id="profile-name"
                                type="text"
                                value={profileForm.data.name}
                                required
                                onChange={(e) => profileForm.setData('name', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                            />
                            {profileForm.errors.name && (
                                <p className="mt-1 text-xs text-rose-600">{profileForm.errors.name}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="profile-email" className="block text-sm font-medium text-slate-700">
                                Email
                            </label>
                            <input
                                id="profile-email"
                                type="email"
                                value={profileForm.data.email}
                                required
                                onChange={(e) => profileForm.setData('email', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                            />
                            {profileForm.errors.email && (
                                <p className="mt-1 text-xs text-rose-600">{profileForm.errors.email}</p>
                            )}
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={profileForm.processing}
                                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
                            >
                                {profileForm.processing ? 'Saving...' : 'Save changes'}
                            </button>
                        </div>
                    </form>
                </section>

                <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
                    <h2 className="text-base font-semibold text-slate-900">Update password</h2>
                    <form onSubmit={submitPassword} className="mt-4 space-y-4">
                        <div>
                            <label htmlFor="current-password" className="block text-sm font-medium text-slate-700">
                                Current password
                            </label>
                            <input
                                id="current-password"
                                type="password"
                                value={passwordForm.data.current_password}
                                required
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                            />
                            {passwordForm.errors.current_password && (
                                <p className="mt-1 text-xs text-rose-600">{passwordForm.errors.current_password}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="new-password" className="block text-sm font-medium text-slate-700">
                                New password
                            </label>
                            <input
                                id="new-password"
                                type="password"
                                value={passwordForm.data.password}
                                required
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                            />
                            {passwordForm.errors.password && (
                                <p className="mt-1 text-xs text-rose-600">{passwordForm.errors.password}</p>
                            )}
                        </div>

                        <div>
                            <label htmlFor="confirm-new-password" className="block text-sm font-medium text-slate-700">
                                Confirm new password
                            </label>
                            <input
                                id="confirm-new-password"
                                type="password"
                                value={passwordForm.data.password_confirmation}
                                required
                                onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                            />
                        </div>

                        <div className="flex justify-end">
                            <button
                                type="submit"
                                disabled={passwordForm.processing}
                                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800 disabled:opacity-60"
                            >
                                {passwordForm.processing ? 'Updating...' : 'Update password'}
                            </button>
                        </div>
                    </form>
                </section>

                <section className="rounded-xl border border-rose-200 bg-white p-6 shadow-2xs">
                    <h2 className="text-base font-semibold text-rose-700">Delete account</h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Permanently remove your account and tickets you created. This action cannot be undone.
                    </p>

                    {!confirmingDelete ? (
                        <button
                            type="button"
                            onClick={() => setConfirmingDelete(true)}
                            className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-medium text-rose-700 transition hover:bg-rose-100"
                        >
                            Delete account
                        </button>
                    ) : (
                        <form onSubmit={submitDelete} className="mt-4 space-y-3">
                            <div>
                                <label htmlFor="delete-password" className="block text-sm font-medium text-slate-700">
                                    Confirm with your password
                                </label>
                                <input
                                    id="delete-password"
                                    type="password"
                                    value={deleteForm.data.password}
                                    required
                                    autoFocus
                                    onChange={(e) => deleteForm.setData('password', e.target.value)}
                                    className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/10"
                                />
                                {deleteForm.errors.password && (
                                    <p className="mt-1 text-xs text-rose-600">{deleteForm.errors.password}</p>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <button
                                    type="submit"
                                    disabled={deleteForm.processing}
                                    className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700 disabled:opacity-60"
                                >
                                    Confirm deletion
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setConfirmingDelete(false)}
                                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                >
                                    Cancel
                                </button>
                            </div>
                        </form>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
