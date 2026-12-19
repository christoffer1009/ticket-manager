import { Head } from '@inertiajs/react';
import { useState } from 'react';
import { Card } from '@/components/ui/card';
import { AppLayout } from '@/layouts/AppLayout';
import { getInitials } from '@/lib/format';

interface BreakdownItem {
    key: string;
    label: string;
    count: number;
}

interface TimelinePoint {
    date: string;
    iso: string;
    created: number;
    closed: number;
}

interface TopTechnician {
    id: number;
    name: string;
    role: string;
    closed_count: number;
    active_count: number;
}

interface ReportsIndexProps {
    kpis: {
        total: number;
        active: number;
        closed: number;
        overdue: number;
        avg_resolution_hours: number;
    };
    by_status: BreakdownItem[];
    by_priority: BreakdownItem[];
    timeline: TimelinePoint[];
    top_technicians: TopTechnician[];
}

const STATUS_BAR_COLOR: Record<string, string> = {
    open: 'bg-sky-500',
    in_progress: 'bg-amber-500',
    resolved: 'bg-emerald-500',
    closed: 'bg-slate-500',
};

const PRIORITY_BAR_COLOR: Record<string, string> = {
    low: 'bg-slate-400',
    medium: 'bg-blue-500',
    high: 'bg-orange-500',
    critical: 'bg-rose-500',
};

export default function ReportsIndex({
    kpis,
    by_status,
    by_priority,
    timeline,
    top_technicians,
}: ReportsIndexProps) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    const maxDataValue = Math.max(
        1,
        ...timeline.map((p) => Math.max(p.created, p.closed)),
    );
    const tickStep = Math.max(1, Math.ceil(maxDataValue / 4));
    const yMax = Math.max(tickStep, Math.ceil(maxDataValue / tickStep) * tickStep);
    const yTicks: number[] = [];
    for (let v = 0; v <= yMax; v += tickStep) {
        yTicks.push(v);
    }

    const chartWidth = 720;
    const chartHeight = 220;
    const padX = 24;
    const padY = 20;
    const plotW = chartWidth - padX * 2;
    const plotH = chartHeight - padY * 2;

    const toX = (i: number) => padX + (i / Math.max(1, timeline.length - 1)) * plotW;
    const toY = (val: number) => padY + plotH - (val / yMax) * plotH;

    const createdPath = timeline
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.created).toFixed(1)}`)
        .join(' ');

    const closedPath = timeline
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.closed).toFixed(1)}`)
        .join(' ');

    const activeHover = hoveredIndex !== null ? timeline[hoveredIndex] : null;

    return (
        <AppLayout>
            <Head title="Reports" />

            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight text-foreground">Operational Reports</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Aggregated ticket throughput, SLA compliance, and team resolution metrics.
                    </p>
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                    <Card className="p-4">
                        <div className="text-xs font-medium text-muted-foreground">Total Tickets</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">{kpis.total}</div>
                    </Card>
                    <Card className="p-4">
                        <div className="text-xs font-medium text-muted-foreground">Active</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-sky-600 dark:text-sky-400">
                            {kpis.active}
                        </div>
                    </Card>
                    <Card className="p-4">
                        <div className="text-xs font-medium text-muted-foreground">Closed</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400">
                            {kpis.closed}
                        </div>
                    </Card>
                    <Card className="p-4">
                        <div className="text-xs font-medium text-muted-foreground">SLA Breached</div>
                        <div
                            className={`mt-1 text-2xl font-semibold tabular-nums ${
                                kpis.overdue > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-foreground'
                            }`}
                        >
                            {kpis.overdue}
                        </div>
                    </Card>
                    <Card className="col-span-2 p-4 lg:col-span-1">
                        <div className="text-xs font-medium text-muted-foreground">Avg. Resolution</div>
                        <div className="mt-1 text-2xl font-semibold tabular-nums text-foreground">
                            {kpis.avg_resolution_hours}h
                        </div>
                    </Card>
                </div>

                {/* 30-day Created vs Closed SVG Chart */}
                <Card className="p-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-semibold text-foreground">
                                30-Day Volume: Created vs. Closed
                            </h2>
                            <p className="text-xs text-muted-foreground">
                                {activeHover
                                    ? `${activeHover.date}: ${activeHover.created} created, ${activeHover.closed} closed`
                                    : 'Hover over any day to inspect daily ticket throughput.'}
                            </p>
                        </div>
                        <div className="flex items-center gap-4 text-xs font-medium text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
                                Created
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                                Closed
                            </span>
                        </div>
                    </div>

                    <div className="mt-4 overflow-x-auto">
                        <svg
                            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                            className="h-56 w-full min-w-[540px]"
                            role="img"
                            aria-label="30-day created vs closed ticket volume chart"
                        >
                            {yTicks.map((tick) => {
                                const y = toY(tick);
                                return (
                                    <g key={tick}>
                                        <line
                                            x1={padX}
                                            x2={chartWidth - padX}
                                            y1={y}
                                            y2={y}
                                            className="stroke-border"
                                            strokeDasharray="3 3"
                                        />
                                        <text x={4} y={y + 4} className="fill-muted-foreground text-[10px]">
                                            {tick}
                                        </text>
                                    </g>
                                );
                            })}

                            <path d={createdPath} fill="none" stroke="#0ea5e9" strokeWidth="2.25" strokeLinejoin="round" />
                            <path d={closedPath} fill="none" stroke="#10b981" strokeWidth="2.25" strokeLinejoin="round" />

                            {timeline.map((point, idx) => {
                                const x = toX(idx);
                                const isHovered = hoveredIndex === idx;
                                return (
                                    <g key={point.iso}>
                                        {isHovered && (
                                            <line
                                                x1={x}
                                                x2={x}
                                                y1={padY}
                                                y2={padY + plotH}
                                                className="stroke-muted-foreground"
                                                strokeWidth="1"
                                            />
                                        )}
                                        <circle
                                            cx={x}
                                            cy={toY(point.created)}
                                            r={isHovered ? 4.5 : 2.5}
                                            className="fill-sky-500"
                                        />
                                        <circle
                                            cx={x}
                                            cy={toY(point.closed)}
                                            r={isHovered ? 4.5 : 2.5}
                                            className="fill-emerald-500"
                                        />
                                        <rect
                                            x={x - plotW / timeline.length / 2}
                                            y={padY}
                                            width={plotW / timeline.length}
                                            height={plotH}
                                            fill="transparent"
                                            onMouseEnter={() => setHoveredIndex(idx)}
                                            onMouseLeave={() => setHoveredIndex(null)}
                                        />
                                        {idx % 6 === 0 && (
                                            <text
                                                x={x}
                                                y={chartHeight - 3}
                                                textAnchor="middle"
                                                className="fill-muted-foreground text-[10px]"
                                            >
                                                {point.date}
                                            </text>
                                        )}
                                    </g>
                                );
                            })}
                        </svg>
                    </div>
                </Card>

                {/* Status & Priority Breakdowns */}
                <div className="grid gap-6 md:grid-cols-2">
                    <Card className="p-6">
                        <h2 className="text-base font-semibold text-foreground">Tickets by Status</h2>
                        <div className="mt-4 space-y-3.5">
                            {by_status.map((item) => {
                                const pct = kpis.total > 0 ? Math.round((item.count / kpis.total) * 100) : 0;
                                return (
                                    <div key={item.key}>
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="font-medium text-foreground">{item.label}</span>
                                            <span className="tabular-nums text-muted-foreground">
                                                {item.count} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                                            <div
                                                className={`h-full rounded-full ${STATUS_BAR_COLOR[item.key] ?? 'bg-slate-600'}`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>

                    <Card className="p-6">
                        <h2 className="text-base font-semibold text-foreground">Tickets by Priority</h2>
                        <div className="mt-4 space-y-3.5">
                            {by_priority.map((item) => {
                                const pct = kpis.total > 0 ? Math.round((item.count / kpis.total) * 100) : 0;
                                return (
                                    <div key={item.key}>
                                        <div className="flex items-center justify-between text-sm">
                                            <span className="font-medium text-foreground">{item.label}</span>
                                            <span className="tabular-nums text-muted-foreground">
                                                {item.count} ({pct}%)
                                            </span>
                                        </div>
                                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                                            <div
                                                className={`h-full rounded-full ${PRIORITY_BAR_COLOR[item.key] ?? 'bg-slate-600'}`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </Card>
                </div>

                {/* Top Technicians Leaderboard */}
                <Card className="overflow-hidden">
                    <div className="border-b border-border px-6 py-4">
                        <h2 className="text-base font-semibold text-foreground">Top Resolvers</h2>
                        <p className="text-xs text-muted-foreground">Staff ranked by total closed tickets.</p>
                    </div>
                    {top_technicians.length === 0 ? (
                        <div className="px-6 py-10 text-center text-sm text-muted-foreground">
                            No closed tickets assigned to staff yet.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-border text-left text-sm">
                                <thead className="bg-muted/60 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                                    <tr>
                                        <th className="px-6 py-3">Staff Member</th>
                                        <th className="px-6 py-3">Role</th>
                                        <th className="px-6 py-3 text-right">Active Queue</th>
                                        <th className="px-6 py-3 text-right">Closed Tickets</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-border">
                                    {top_technicians.map((tech) => (
                                        <tr key={tech.id}>
                                            <td className="px-6 py-3.5">
                                                <div className="flex items-center gap-2.5">
                                                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground">
                                                        {getInitials(tech.name)}
                                                    </span>
                                                    <span className="font-medium text-foreground">{tech.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-6 py-3.5 text-muted-foreground">{tech.role}</td>
                                            <td className="px-6 py-3.5 text-right tabular-nums text-muted-foreground">
                                                {tech.active_count}
                                            </td>
                                            <td className="px-6 py-3.5 text-right font-semibold tabular-nums text-foreground">
                                                {tech.closed_count}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            </div>
        </AppLayout>
    );
}
