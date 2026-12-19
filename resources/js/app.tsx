import '../css/app.css';

import { createInertiaApp } from '@inertiajs/react';
import { createRoot } from 'react-dom/client';
import { Toaster } from 'sonner';
import type { ComponentType } from 'react';
import { ThemeProvider, useTheme } from '@/lib/theme';

const appName = import.meta.env.VITE_APP_NAME || 'Ticket Manager';

function ThemedToaster() {
    const { resolvedTheme } = useTheme();
    return (
        <Toaster
            theme={resolvedTheme}
            position="bottom-right"
            richColors
            closeButton
            toastOptions={{
                duration: 4500,
            }}
        />
    );
}

createInertiaApp({
    title: (title) => (title ? `${title} — ${appName}` : appName),
    resolve: (name) => {
        const pages = import.meta.glob<{ default: ComponentType }>('./pages/**/*.tsx', { eager: true });
        const page = pages[`./pages/${name}.tsx`];
        if (!page) {
            throw new Error(`Inertia page not found: ./pages/${name}.tsx`);
        }
        return page;
    },
    setup({ el, App, props }) {
        createRoot(el).render(
            <ThemeProvider>
                <App {...props} />
                <ThemedToaster />
            </ThemeProvider>,
        );
    },
    progress: {
        color: '#0284c7',
    },
});
