import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Label } from '@/components/ui/form';
import { GuestLayout } from '@/layouts/GuestLayout';

export default function Register() {
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/register', {
            onFinish: () => reset('password', 'password_confirmation'),
        });
    };

    return (
        <GuestLayout title="Create client account" subtitle="Open support tickets and track their progress">
            <Head title="Register" />

            <form onSubmit={submit} className="space-y-4">
                <div>
                    <Label htmlFor="name">Full name</Label>
                    <Input
                        id="name"
                        type="text"
                        value={data.name}
                        autoComplete="name"
                        autoFocus
                        required
                        onChange={(e) => setData('name', e.target.value)}
                        className="mt-1"
                    />
                    {errors.name && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.name}</p>}
                </div>

                <div>
                    <Label htmlFor="email">Email</Label>
                    <Input
                        id="email"
                        type="email"
                        value={data.email}
                        autoComplete="username"
                        required
                        onChange={(e) => setData('email', e.target.value)}
                        className="mt-1"
                    />
                    {errors.email && <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.email}</p>}
                </div>

                <div>
                    <Label htmlFor="password">Password</Label>
                    <Input
                        id="password"
                        type="password"
                        value={data.password}
                        autoComplete="new-password"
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
                        autoComplete="new-password"
                        required
                        onChange={(e) => setData('password_confirmation', e.target.value)}
                        className="mt-1"
                    />
                    {errors.password_confirmation && (
                        <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.password_confirmation}</p>
                    )}
                </div>

                <p className="rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
                    Self-registered accounts start with the <strong className="text-foreground">Client</strong> role.
                    Staff roles are assigned by an administrator.
                </p>

                <Button type="submit" disabled={processing} className="w-full">
                    {processing ? 'Creating account...' : 'Create account'}
                </Button>
            </form>

            <p className="mt-5 text-center text-sm text-muted-foreground">
                Already have an account?{' '}
                <Link href="/login" className="font-medium text-foreground hover:underline">
                    Sign in
                </Link>
            </p>
        </GuestLayout>
    );
}
