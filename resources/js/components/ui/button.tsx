import { cva, type VariantProps } from 'class-variance-authority';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
    'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-50',
    {
        variants: {
            variant: {
                default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
                secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
                outline: 'border border-border bg-card text-foreground shadow-2xs hover:bg-accent hover:text-accent-foreground',
                ghost: 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
                destructive: 'bg-destructive text-destructive-foreground shadow-xs hover:bg-destructive/90',
                destructiveOutline:
                    'border border-rose-200 bg-card text-rose-600 shadow-2xs hover:bg-rose-50 dark:border-rose-900/70 dark:text-rose-400 dark:hover:bg-rose-950/50',
            },
            size: {
                default: 'h-9 px-3.5 py-2',
                sm: 'h-8 rounded-md px-3 text-xs',
                lg: 'h-10 px-5',
                icon: 'h-9 w-9',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
);

export interface ButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement>,
        VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, ...props }: ButtonProps) {
    return <button className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
