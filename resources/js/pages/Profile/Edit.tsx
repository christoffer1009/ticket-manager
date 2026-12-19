import { Head, useForm, usePage } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { RoleBadge } from '@/components/Badges';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/form';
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
            onSuccess: () => {
                passwordForm.reset();
                toast.success('Password updated.');
            },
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
                        <h1 className="text-xl font-semibold tracking-tight text-foreground">Profile Settings</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Manage your account information and credentials.
                        </p>
                    </div>
                    <RoleBadge role={user.role} label={user.role_label} />
                </div>

                <Card className="p-6">
                    <h2 className="text-base font-semibold text-foreground">Account information</h2>
                    <form onSubmit={submitProfile} className="mt-4 space-y-4">
                        <div>
                            <Label htmlFor="profile-name">Name</Label>
                            <Input
                                id="profile-name"
                                type="text"
                                value={profileForm.data.name}
                                required
                                onChange={(e) => profileForm.setData('name', e.target.value)}
                                className="mt-1"
                            />
                            {profileForm.errors.name && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {profileForm.errors.name}
                                </p>
                            )}
                        </div>

                        <div>
                            <Label htmlFor="profile-email">Email</Label>
                            <Input
                                id="profile-email"
                                type="email"
                                value={profileForm.data.email}
                                required
                                onChange={(e) => profileForm.setData('email', e.target.value)}
                                className="mt-1"
                            />
                            {profileForm.errors.email && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {profileForm.errors.email}
                                </p>
                            )}
                        </div>

                        <div className="flex justify-end">
                            <Button type="submit" disabled={profileForm.processing}>
                                {profileForm.processing ? 'Saving...' : 'Save changes'}
                            </Button>
                        </div>
                    </form>
                </Card>

                <Card className="p-6">
                    <h2 className="text-base font-semibold text-foreground">Update password</h2>
                    <form onSubmit={submitPassword} className="mt-4 space-y-4">
                        <div>
                            <Label htmlFor="current-password">Current password</Label>
                            <Input
                                id="current-password"
                                type="password"
                                value={passwordForm.data.current_password}
                                required
                                onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                                className="mt-1"
                            />
                            {passwordForm.errors.current_password && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {passwordForm.errors.current_password}
                                </p>
                            )}
                        </div>

                        <div>
                            <Label htmlFor="new-password">New password</Label>
                            <Input
                                id="new-password"
                                type="password"
                                value={passwordForm.data.password}
                                required
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                className="mt-1"
                            />
                            {passwordForm.errors.password && (
                                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                    {passwordForm.errors.password}
                                </p>
                            )}
                        </div>

                        <div>
                            <Label htmlFor="confirm-new-password">Confirm new password</Label>
                            <Input
                                id="confirm-new-password"
                                type="password"
                                value={passwordForm.data.password_confirmation}
                                required
                                onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                className="mt-1"
                            />
                        </div>

                        <div className="flex justify-end">
                            <Button type="submit" disabled={passwordForm.processing}>
                                {passwordForm.processing ? 'Updating...' : 'Update password'}
                            </Button>
                        </div>
                    </form>
                </Card>

                <Card className="border-rose-200 p-6 dark:border-rose-900/70">
                    <h2 className="text-base font-semibold text-rose-600 dark:text-rose-400">Delete account</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Permanently remove your account and tickets you created. This action cannot be undone.
                    </p>

                    {!confirmingDelete ? (
                        <Button
                            type="button"
                            variant="destructiveOutline"
                            onClick={() => setConfirmingDelete(true)}
                            className="mt-4"
                        >
                            Delete account
                        </Button>
                    ) : (
                        <form onSubmit={submitDelete} className="mt-4 space-y-3">
                            <div>
                                <Label htmlFor="delete-password">Confirm with your password</Label>
                                <Input
                                    id="delete-password"
                                    type="password"
                                    value={deleteForm.data.password}
                                    required
                                    autoFocus
                                    onChange={(e) => deleteForm.setData('password', e.target.value)}
                                    className="mt-1"
                                />
                                {deleteForm.errors.password && (
                                    <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                                        {deleteForm.errors.password}
                                    </p>
                                )}
                            </div>
                            <div className="flex items-center gap-2">
                                <Button type="submit" variant="destructive" disabled={deleteForm.processing}>
                                    Confirm deletion
                                </Button>
                                <Button type="button" variant="outline" onClick={() => setConfirmingDelete(false)}>
                                    Cancel
                                </Button>
                            </div>
                        </form>
                    )}
                </Card>
            </div>
        </AppLayout>
    );
}
