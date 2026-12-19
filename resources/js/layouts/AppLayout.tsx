import { Link, router, usePage } from '@inertiajs/react';
import { BarChart3, LifeBuoy, LogOut, Menu, Plus, Ticket, User as UserIcon, Users, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { RoleBadge } from '@/components/Badges';
import { FlashBanner } from '@/components/FlashBanner';
import { getInitials } from '@/lib/format';
import type { SharedProps } from '@/types';

interface AppLayoutProps {
    children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
    const { url, props } = usePage<SharedProps>();
    const user = props.auth.user;
    const [mobileOpen, setMobileOpen] = useState(false);

    const navItems = [
        { label: 'Tickets', href: '/tickets', icon: Ticket, active: url.startsWith('/tickets') },
        ...(user?.is_admin
            ? [
                  { label: 'Reports', href: '/reports', icon: BarChart3, active: url.startsWith('/reports') },
                  { label: 'Team', href: '/users', icon: Users, active: url.startsWith('/users') },
              ]
            : []),
    ];

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-15 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-7">
                        <Link
                            href="/tickets"
                            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-slate-900"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white shadow-xs">
                                <LifeBuoy className="h-4 w-4" />
                            </span>
                            <span>Ticket Manager</span>
                        </Link>

                        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                                            item.active
                                                ? 'bg-slate-100 text-slate-900'
                                                : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4" />
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="hidden items-center gap-3 md:flex">
                        <Link
                            href="/tickets/create"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-sm font-medium text-white shadow-xs transition hover:bg-slate-800"
                        >
                            <Plus className="h-4 w-4" />
                            New Ticket
                        </Link>

                        {user && (
                            <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3">
                                <Link
                                    href="/profile"
                                    className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition hover:bg-slate-100"
                                >
                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                                        {getInitials(user.name)}
                                    </span>
                                    <div className="text-left leading-tight">
                                        <div className="text-xs font-medium text-slate-900">{user.name}</div>
                                        <div className="mt-0.5">
                                            <RoleBadge role={user.role} label={user.role_label} />
                                        </div>
                                    </div>
                                </Link>
                                <button
                                    type="button"
                                    onClick={handleLogout}
                                    title="Sign out"
                                    aria-label="Sign out"
                                    className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                                >
                                    <LogOut className="h-4 w-4" />
                                </button>
                            </div>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileOpen((prev) => !prev)}
                        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
                        aria-label="Toggle menu"
                    >
                        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                    </button>
                </div>

                {mobileOpen && (
                    <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
                        <div className="flex flex-col gap-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setMobileOpen(false)}
                                        className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                                            item.active ? 'bg-slate-100 text-slate-900' : 'text-slate-600'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4" />
                                        {item.label}
                                    </Link>
                                );
                            })}
                            <Link
                                href="/tickets/create"
                                onClick={() => setMobileOpen(false)}
                                className="mt-1 flex items-center gap-2.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white"
                            >
                                <Plus className="h-4 w-4" />
                                New Ticket
                            </Link>
                            <Link
                                href="/profile"
                                onClick={() => setMobileOpen(false)}
                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600"
                            >
                                <UserIcon className="h-4 w-4" />
                                Profile ({user?.name})
                            </Link>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600"
                            >
                                <LogOut className="h-4 w-4" />
                                Sign out
                            </button>
                        </div>
                    </div>
                )}
            </header>

            <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
                <FlashBanner />
                {children}
            </main>
        </div>
    );
}
