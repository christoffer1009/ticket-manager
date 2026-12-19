import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form';
import { GuestLayout } from '@/layouts/GuestLayout';

export default function ConfirmPassword() {
    const { data, setData, post, processing, errors, reset } = useForm({ password: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/confirm-password', { onFinish: () => reset('password') });
    };

    return (
        <GuestLayout title="Confirm password" subtitle="Please confirm your password before continuing">
            <Head title="Confirm Password" />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <Label htmlFor="password">Password</Label>
                    <Input
                        id="password"
                        type="password"
                        value={data.password}
                        required
                        autoFocus
                        onChange={(e) => setData('password', e.target.value)}
                        className="mt-1"
                    />
                    {errors.password && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.password}</p>
                    )}
                </div>

                <Button type="submit" disabled={processing} className="w-full">
                    Confirm
                </Button>
            </form>
        </GuestLayout>
    );
}
