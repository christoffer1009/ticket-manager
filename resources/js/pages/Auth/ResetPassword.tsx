import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form';
import { GuestLayout } from '@/layouts/GuestLayout';

export default function ResetPassword({ token, email }: { token: string; email: string }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        token,
        email,
        password: '',
        password_confirmation: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/reset-password', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout title="Choose a new password">
            <Head title="Reset Password" />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        value={data.email}
                        required
                        onChange={(e) => setData('email', e.target.value)}
                        className="mt-1"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.email}</p>}
                </div>

                <div>
                    <Label htmlFor="password">New password</Label>
                    <Input
                        id="password"
                        type="password"
                        value={data.password}
                        required
                        onChange={(e) => setData('password', e.target.value)}
                        className="mt-1"
                    />
                    {errors.password && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.password}</p>
                    )}
                </div>

                <div>
                    <Label htmlFor="password_confirmation">Confirm password</Label>
                    <Input
                        id="password_confirmation"
                        type="password"
                        value={data.password_confirmation}
                        required
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        className="mt-1"
                    />
                    {errors.password_confirmation && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.password_confirmation}</p>
                    )}
                </div>

                <Button type="submit" disabled={processing} className="w-full">
                    {processing ? 'Saving...' : 'Reset password'}
                </Button>
            </form>
        </GuestLayout>
    );
}
