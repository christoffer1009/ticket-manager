import { Head, Link, useForm, usePage } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form';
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
        <GuestLayout title="Sign in to Ticket Manager" subtitle="Role-based help desk with real-time updates and SLA tracking">
            <Head title="Sign in" />

            {status && (
                <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300">
                    {status}
                </div>
            )}

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        value={data.email}
                        autoComplete="username"
                        autoFocus
                        required
                        onChange={(e) => setData('email', e.target.value)}
                        className="mt-1"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.email}</p>}
                </div>

                <div>
                    <div className="flex items-center justify-between">
                        <Label htmlFor="password">Password</Label>
                        {canResetPassword && (
                            <Link
                                href="/forgot-password"
                                className="text-xs font-medium text-muted-foreground hover:text-foreground"
                            >
                                Forgot password?
                            </Link>
                        )}
                    </div>
                    <Input
                        id="password"
                        type="password"
                        value={data.password}
                        autoComplete="current-password"
                        required
                        onChange={(e) => setData('password', e.target.value)}
                        className="mt-1"
                    />
                    {errors.password && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.password}</p>
                    )}
                </div>

                <label className="flex items-center gap-2 text-sm text-muted-foreground">
                    <input
                        type="checkbox"
                        checked={data.remember}
                        onChange={(e) => setData('remember', e.target.checked)}
                        className="h-4 w-4 rounded border-input text-primary focus:ring-ring"
                    />
                    Remember me
                </label>

                <Button type="submit" disabled={processing} className="w-full">
                    {processing ? 'Signing in...' : 'Sign in'}
                </Button>
            </form>

            {demo_mode && (
                <div className="mt-6 border-t border-border pt-5">
                    <p className="text-xs font-medium text-muted-foreground">
                        <span className="uppercase tracking-wider">Quick demo accounts</span> (password:{' '}
                        <code className="font-mono text-foreground">password</code>)
                    </p>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                        {DEMO_ACCOUNTS.map((account) => (
                            <button
                                key={account.email}
                                type="button"
                                onClick={() => fillDemo(account.email)}
                                className="rounded-lg border border-border bg-muted/50 px-2.5 py-2 text-left transition hover:bg-accent"
                            >
                                <div className="text-xs font-semibold text-foreground">{account.label}</div>
                                <div className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                                    {account.roleNote}
                                </div>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <p className="mt-5 text-center text-sm text-muted-foreground">
                New client?{' '}
                <Link href="/register" className="font-medium text-foreground hover:underline">
                    Create an account
                </Link>
            </p>
        </GuestLayout>
    );
}
