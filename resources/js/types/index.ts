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

export interface SharedProps {
    auth: {
        user: AuthUser | null;
    };
    flash: {
        success: string | null;
        error: string | null;
    };
    demo_mode: boolean;
    [key: string]: unknown;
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
