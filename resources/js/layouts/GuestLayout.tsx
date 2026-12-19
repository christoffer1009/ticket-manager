import { Link } from '@inertiajs/react';
import { LifeBuoy } from 'lucide-react';
import type { ReactNode } from 'react';
import { FlashToaster } from '@/components/FlashToaster';
import { Card } from '@/components/ui/card';
import { ThemeToggle } from '@/components/ui/theme-toggle';

interface GuestLayoutProps {
    title: string;
    subtitle?: string;
    children: ReactNode;
}

export function GuestLayout({ title, subtitle, children }: GuestLayoutProps) {
    return (
        <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-foreground transition-colors">
            <FlashToaster />
            <div className="absolute top-4 right-4">
                <ThemeToggle />
            </div>
            <div className="w-full max-w-md">
                <div className="mb-6 flex flex-col items-center text-center">
                    <Link
                        href="/login"
                        className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"
                    >
                        <LifeBuoy className="h-5 w-5" />
                    </Link>
                    <h1 className="text-xl font-semibold tracking-tight text-foreground">{title}</h1>
                    {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
                </div>
                <Card className="p-6 sm:p-7">{children}</Card>
            </div>
        </div>
    );
}
