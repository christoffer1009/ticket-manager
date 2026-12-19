import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { GuestLayout } from '@/layouts/GuestLayout';

export default function ForgotPassword({ status }: { status?: string }) {
    const { data, setData, post, processing, errors } = useForm({ email: '' });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/forgot-password');
    };

    return (
        <GuestLayout title="Reset your password" subtitle="Enter your email and we will send a password reset link">
            <Head title="Forgot Password" />

            {status && (
                <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="email" className="block text-sm font-medium text-slate-700">
                        Email
                    </label>
                    <input
                        id="email"
                        type="email"
                        value={data.email}
                        required
                        autoFocus
                        onChange={(e) => setData('email', e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-2xs focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                >
                    {processing ? 'Sending...' : 'Email reset link'}
                </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
                <Link href="/login" className="font-medium text-slate-900 hover:underline">
                    Back to sign in
                </Link>
            </p>
        </GuestLayout>
    );
}
