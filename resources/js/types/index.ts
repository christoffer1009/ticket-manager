export type UserRoleValue = 'admin' | 'technician' | 'client';
export type TicketStatusValue = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriorityValue = 'low' | 'medium' | 'high' | 'critical';
export type TicketCategoryValue = 'bug' | 'access' | 'billing' | 'feature' | 'infrastructure' | 'other';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: UserRoleValue;
    role_label: string;
    is_admin: boolean;
    is_staff: boolean;
}

export interface RealtimeConfig {
    enabled: boolean;
    key: string | null;
    host: string | null;
    port: number | null;
    scheme: string | null;
}

export interface NotificationItem {
    id: string;
    ticket_id: number | null;
    ticket_title: string | null;
    summary: string;
    category: 'assigned' | 'status_changed' | 'comment' | 'sla_breached' | 'ticket_update' | string;
    url: string;
    read_at: string | null;
    created_at: string | null;
}

export interface NotificationsProp {
    unread_count: number;
    items: NotificationItem[];
}

export interface PresenceMember {
    id: number;
    name: string;
    role: string;
}

export interface UserNotificationPayload {
    ticket_id: number;
    summary: string;
    category: string;
    occurred_at: string;
}

export interface SharedProps {
    auth: {
        user: AuthUser | null;
    };
    notifications: NotificationsProp;
    flash: {
        id?: string | null;
        success: string | null;
        error: string | null;
    };
    demo_mode: boolean;
    realtime: RealtimeConfig;
    [key: string]: unknown;
}

export interface TicketChangedPayload {
    ticket_id: number;
    title: string;
    change_type: 'created' | 'updated' | 'assigned' | 'deleted';
    summary: string;
    actor_id: number;
    actor_name: string;
    occurred_at: string;
}

export interface CommentPostedPayload {
    ticket_id: number;
    title: string;
    comment_id: number;
    is_internal: boolean;
    action: 'created' | 'updated' | 'deleted';
    actor_id: number;
    actor_name: string;
    occurred_at: string;
}

export interface SelectOption<T extends string = string> {
    value: T;
    label: string;
    sla_hours?: number;
}

export interface StaffOption {
    id: number;
    name: string;
    role: string;
}

export interface TicketListItem {
    id: number;
    title: string;
    status: TicketStatusValue;
    status_label: string;
    priority: TicketPriorityValue;
    priority_label: string;
    category: TicketCategoryValue;
    category_label: string;
    requester: { id: number; name: string } | null;
    assignee: { id: number; name: string } | null;
    comments_count: number;
    is_overdue: boolean;
    sla_due_at: string | null;
    created_at: string | null;
}

export interface TicketDetail {
    id: number;
    title: string;
    description: string;
    status: TicketStatusValue;
    status_label: string;
    priority: TicketPriorityValue;
    priority_label: string;
    category: TicketCategoryValue;
    category_label: string;
    is_overdue: boolean;
    sla_due_at: string | null;
    closed_at: string | null;
    created_at: string | null;
    updated_at: string | null;
    requester: { id: number; name: string; email: string };
    assignee: { id: number; name: string; email: string } | null;
}

export interface CommentItem {
    id: number;
    body: string;
    is_internal: boolean;
    created_at: string | null;
    updated_at: string | null;
    author: {
        id: number;
        name: string;
        role: UserRoleValue;
        role_label: string;
    };
    can: {
        update: boolean;
        delete: boolean;
    };
}

export interface ActivityItem {
    id: number;
    action: string;
    action_label: string;
    actor_name: string;
    metadata: Record<string, string | number | null> | null;
    created_at: string | null;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface Paginated<T> {
    data: T[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
}

export interface UserItem {
    id: number;
    name: string;
    email: string;
    role: UserRoleValue;
    role_label: string;
    requested_tickets_count: number;
    assigned_tickets_count: number;
    created_at: string | null;
    can_update_role: boolean;
}
