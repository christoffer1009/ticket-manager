import { Link } from '@inertiajs/react';
import { LifeBuoy } from 'lucide-react';
import type { ReactNode } from 'react';

interface GuestLayoutProps {
    title: string;
    subtitle?: string;
    children: ReactNode;
}

export function GuestLayout({ title, subtitle, children }: GuestLayoutProps) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
            <div className="w-full max-w-md">
                <div className="mb-6 flex flex-col items-center text-center">
                    <Link
                        href="/login"
                        className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white shadow-sm"
                    >
                        <LifeBuoy className="h-5 w-5" />
                    </Link>
                    <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
                    {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
                </div>
                <div className="rounded-xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-7">
                    {children}
                </div>
            </div>
        </div>
    );
}
