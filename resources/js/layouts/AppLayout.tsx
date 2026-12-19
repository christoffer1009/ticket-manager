import { Link, router, usePage } from '@inertiajs/react';
import { BarChart3, LifeBuoy, LogOut, Menu, Plus, Radio, Ticket, User as UserIcon, Users, X } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { RoleBadge } from '@/components/Badges';
import { FlashToaster } from '@/components/FlashToaster';
import { NotificationBell } from '@/components/NotificationBell';
import { Button, buttonVariants } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ui/theme-toggle';
import { useRealtimeStatus } from '@/lib/echo';
import { getInitials } from '@/lib/format';
import type { SharedProps } from '@/types';

interface AppLayoutProps {
    children: ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
    const { url, props } = usePage<SharedProps>();
    const user = props.auth.user;
    const realtimeStatus = useRealtimeStatus(props.realtime);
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
        <div className="min-h-screen bg-background text-foreground transition-colors">
            <FlashToaster />
            <header className="sticky top-0 z-30 border-b border-border bg-card/90 backdrop-blur">
                <div className="mx-auto flex h-15 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center gap-6">
                        <Link
                            href="/tickets"
                            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-foreground"
                        >
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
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
                                                ? 'bg-secondary text-foreground'
                                                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                                        }`}
                                    >
                                        <Icon className="h-4 w-4" />
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="hidden items-center gap-2.5 md:flex">
                        {realtimeStatus === 'connected' && (
                            <span
                                title="Real-time updates connected via Laravel Reverb"
                                data-testid="realtime-live-indicator"
                                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300"
                            >
                                <Radio className="h-3 w-3" />
                                Live
                            </span>
                        )}

                        <NotificationBell />
                        <ThemeToggle />

                        <Link href="/tickets/create" className={buttonVariants({ size: 'sm' })}>
                            <Plus className="h-4 w-4" />
                            New Ticket
                        </Link>

                        {user && (
                            <div className="flex items-center gap-2 border-l border-border pl-2.5">
                                <Link
                                    href="/profile"
                                    className="flex items-center gap-2.5 rounded-lg px-2 py-1 transition hover:bg-accent"
                                >
                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                                        {getInitials(user.name)}
                                    </span>
                                    <div className="text-left leading-tight">
                                        <div className="text-xs font-medium text-foreground">{user.name}</div>
                                        <div className="mt-0.5">
                                            <RoleBadge role={user.role} label={user.role_label} />
                                        </div>
                                    </div>
                                </Link>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    onClick={handleLogout}
                                    title="Sign out"
                                    aria-label="Sign out"
                                >
                                    <LogOut className="h-4 w-4" />
                                </Button>
                            </div>
                        )}
                    </div>

                    <div className="flex items-center gap-1 md:hidden">
                        <NotificationBell />
                        <ThemeToggle />
                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setMobileOpen((prev) => !prev)}
                            aria-label="Toggle menu"
                        >
                            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </Button>
                    </div>
                </div>

                {mobileOpen && (
                    <div className="border-t border-border bg-card px-4 py-3 md:hidden">
                        <div className="flex flex-col gap-1">
                            {navItems.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        onClick={() => setMobileOpen(false)}
                                        className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium ${
                                            item.active ? 'bg-secondary text-foreground' : 'text-muted-foreground'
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
                                className="mt-1 flex items-center gap-2.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
                            >
                                <Plus className="h-4 w-4" />
                                New Ticket
                            </Link>
                            <Link
                                href="/profile"
                                onClick={() => setMobileOpen(false)}
                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground"
                            >
                                <UserIcon className="h-4 w-4" />
                                Profile ({user?.name})
                            </Link>
                            <button
                                type="button"
                                onClick={handleLogout}
                                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 dark:text-rose-400"
                            >
                                <LogOut className="h-4 w-4" />
                                Sign out
                            </button>
                        </div>
                    </div>
                )}
            </header>

            <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">{children}</main>
        </div>
    );
}
