import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { GuestLayout } from '@/layouts/GuestLayout';
import type { SharedProps } from '@/types';

interface LoginProps {
    status?: string;
    canResetPassword: boolean;
}

const DEMO_ACCOUNTS = [
    { label: 'Admin', email: 'admin@ticketmanager.test', roleNote: 'Full access & reports' },
    { label: 'Technician', email: 'tech@ticketmanager.test', roleNote: 'Queue & internal notes' },
    { label: 'Client', email: 'client@ticketmanager.test', roleNote: 'Own tickets only' },
] as const;

export default function Login({ status, canResetPassword }: LoginProps) {
    const { demo_mode } = usePage<SharedProps>().props;
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/login', {
            onFinish: () => reset('password'),
        });
    };

    const fillDemo = (email: string) => {
        setData({
            email,
            password: 'password',
            remember: true,
        });
    };

    return (
        <GuestLayout title="Sign in to Ticket Manager" subtitle="Role-based help desk with SLA tracking and audit logs">
            <Head title="Sign in" />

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
                        autoComplete="username"
                        autoFocus
                        required
                        onChange={(e) => setData('email', e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-2xs transition focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600">{errors.email}</p>}
                </div>

                <div>
                    <div className="flex items-center justify-between">
                        <label htmlFor="password" className="block text-sm font-medium text-slate-700">
                            Password
                        </label>
                        {canResetPassword && (
                            <Link href="/forgot-password" className="text-xs font-medium text-slate-500 hover:text-slate-900">
                                Forgot password?
                            </Link>
                        )}
                    </div>
                    <input
                        id="password"
                        type="password"
                        value={data.password}
                        autoComplete="current-password"
                        required
                        onChange={(e) => setData('password', e.target.value)}
                        className="mt-1 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 shadow-2xs transition focus:border-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                    {errors.password && <p className="mt-1 text-xs text-rose-600">{errors.password}</p>}
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-600">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                    />
                    Remember me
                </label>

                <button
                    type="submit"
                    disabled={processing}
                    className="w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800 disabled:opacity-60"
                >
                    {processing ? 'Signing in...' : 'Sign in'}
                </button>
            </form>

            {demo_mode && (
                <div className="mt-6 border-t border-slate-200 pt-5">
                    <p className="text-xs font-medium text-slate-500">
                        <span className="uppercase tracking-wider">Quick demo accounts</span> (password:{' '}
                        <code className="font-mono text-slate-700">password</code>)
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                        {DEMO_ACCOUNTS.map((account) => (
                            <button
                                key={account.email}
                                type="button"
                                onClick={() => fillDemo(account.email)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-left transition hover:border-slate-300 hover:bg-slate-100"
                            >
                                <div className="text-xs font-semibold text-slate-900">{account.label}</div>
                                <div className="mt-0.5 text-[11px] leading-tight text-slate-500">{account.roleNote}</div>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <p className="mt-5 text-center text-sm text-slate-500">
                New client?{' '}
                <Link href="/register" className="font-medium text-slate-900 hover:underline">
                    Create an account
                </Link>
            </p>
        </GuestLayout>
    );
}
