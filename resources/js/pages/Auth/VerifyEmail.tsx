import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { GuestLayout } from '@/layouts/GuestLayout';

export default function VerifyEmail({ status }: { status?: string }) {
    const { post, processing } = useForm({});

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/email/verification-notification');
    };

    return (
        <GuestLayout title="Verify your email" subtitle="Check your inbox for a verification link before proceeding">
            <Head title="Verify Email" />

            {status === 'verification-link-sent' && (
                <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                    A new verification link has been sent to your email address.
                </div>
            )}

            <form onSubmit={submit} className="space-y-3">
                <Button type="submit" disabled={processing} className="w-full">
                    Resend verification email
                </Button>
                <Button type="button" variant="outline" onClick={() => router.post('/logout')} className="w-full">
                    Sign out
                </Button>
            </form>
        </GuestLayout>
    );
}
