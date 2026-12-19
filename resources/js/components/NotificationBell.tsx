import { router, usePage } from '@inertiajs/react';
import { AlertTriangle, Bell, CheckCheck, MessageSquare, Ticket, UserCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { getEcho } from '@/lib/echo';
import { formatRelativeTime } from '@/lib/format';
import type { NotificationItem, SharedProps, UserNotificationPayload } from '@/types';

export function NotificationBell() {
    const { auth, notifications, realtime } = usePage<SharedProps>().props;
    const user = auth.user;
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        const onPointerDown = (e: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', onPointerDown);
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('mousedown', onPointerDown);
            document.removeEventListener('keydown', onKeyDown);
        };
    }, [open]);

    useEffect(() => {
        if (!user) return;
        const echo = getEcho(realtime);
        if (!echo) return;

        const channelName = `users.${user.id}`;
        const channel = echo.private(channelName);

        channel.listen('.notification.received', (payload: UserNotificationPayload) => {
            router.reload({ only: ['notifications'] });
            if (payload.category === 'sla_breached') {
                toast.warning(payload.summary);
            }
        });

        return () => {
            channel.stopListening('.notification.received');
            echo.leave(channelName);
        };
    }, [user?.id, realtime]);

    if (!user) return null;

    const unreadCount = notifications?.unread_count ?? 0;
    const items = notifications?.items ?? [];

    const handleOpenItem = (item: NotificationItem) => {
        setOpen(false);
        if (!item.read_at) {
            router.patch(
                `/notifications/${item.id}/read`,
                {},
                {
                    preserveScroll: true,
                    onSuccess: () => router.visit(item.url),
                },
            );
            return;
        }
        router.visit(item.url);
    };

    const handleMarkAllRead = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    const renderIcon = (category: string) => {
        if (category === 'sla_breached') {
            return <AlertTriangle className="h-4 w-4 text-rose-500" />;
        }
        if (category === 'assigned') {
            return <UserCheck className="h-4 w-4 text-sky-500" />;
        }
        if (category === 'comment') {
            return <MessageSquare className="h-4 w-4 text-emerald-500" />;
        }
        return <Ticket className="h-4 w-4 text-muted-foreground" />;
    };

    return (
        <div ref={containerRef} className="relative">
            <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setOpen((prev) => !prev)}
                aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
                aria-expanded={open}
                data-testid="notification-bell"
                className="relative"
            >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                    <span
                        data-testid="notification-unread-badge"
                        className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-semibold text-white"
                    >
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </Button>

            {open && (
                <div
                    role="dialog"
                    aria-label="Notifications"
                    data-testid="notification-popover"
                    className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-xl sm:w-96"
                >
                    <div className="flex items-center justify-between border-b border-border px-4 py-3">
                        <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">Notifications</span>
                            {unreadCount > 0 && (
                                <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium text-secondary-foreground">
                                    {unreadCount} unread
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={handleMarkAllRead}
                                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                            >
                                <CheckCheck className="h-3.5 w-3.5" />
                                Mark all read
                            </button>
                        )}
                    </div>

                    {items.length === 0 ? (
                        <div className="px-4 py-8 text-center text-xs text-muted-foreground">
                            You are all caught up. No notifications yet.
                        </div>
                    ) : (
                        <ul className="max-h-96 divide-y divide-border overflow-y-auto">
                            {items.map((item) => {
                                const isUnread = item.read_at === null;
                                return (
                                    <li key={item.id}>
                                        <button
                                            type="button"
                                            onClick={() => handleOpenItem(item)}
                                            className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-accent/60 ${
                                                isUnread ? 'bg-muted/40' : ''
                                            }`}
                                        >
                                            <span className="mt-0.5 shrink-0">{renderIcon(item.category)}</span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-xs font-medium leading-snug text-foreground">
                                                    {item.summary}
                                                </p>
                                                {item.ticket_title && (
                                                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                                        {item.ticket_title}
                                                    </p>
                                                )}
                                                <p className="mt-1 text-[11px] text-muted-foreground">
                                                    {formatRelativeTime(item.created_at)}
                                                </p>
                                            </div>
                                            {isUnread && (
                                                <span
                                                    className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-sky-500"
                                                    aria-label="Unread"
                                                />
                                            )}
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </div>
            )}
        </div>
    );
}
