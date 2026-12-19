<?php

namespace App\Models;

use App\Enums\TicketCategory;
use App\Enums\TicketPriority;
use App\Enums\TicketStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Ticket extends Model
{
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'title',
        'description',
        'status',
        'priority',
        'category',
        'requester_id',
        'assignee_id',
        'sla_due_at',
        'sla_breached_notified_at',
        'closed_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => TicketStatus::class,
            'priority' => TicketPriority::class,
            'category' => TicketCategory::class,
            'sla_due_at' => 'datetime',
            'sla_breached_notified_at' => 'datetime',
            'closed_at' => 'datetime',
        ];
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requester_id');
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assignee_id');
    }

    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    public function activities(): HasMany
    {
        return $this->hasMany(TicketActivity::class);
    }

    public function isOverdue(): bool
    {
        if ($this->status === TicketStatus::Closed || $this->status === TicketStatus::Resolved) {
            return false;
        }

        return $this->sla_due_at !== null && $this->sla_due_at->isPast();
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        if ($user->isStaff()) {
            return $query;
        }

        return $query->where('requester_id', $user->id);
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    public function scopeFilter(Builder $query, array $filters, User $user): Builder
    {
        $search = isset($filters['search']) ? trim((string) $filters['search']) : '';
        if ($search !== '') {
            $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $search);
            $query->where(function (Builder $q) use ($escaped) {
                $q->where('title', 'like', "%{$escaped}%")
                    ->orWhere('description', 'like', "%{$escaped}%");
            });
        }

        $status = $filters['status'] ?? null;
        if ($status === 'active') {
            $query->whereIn('status', TicketStatus::activeValues());
        } elseif ($status === 'not_closed') {
            $query->where('status', '!=', TicketStatus::Closed->value);
        } elseif (is_string($status) && TicketStatus::tryFrom($status) !== null) {
            $query->where('status', $status);
        }

        $priority = $filters['priority'] ?? null;
        if (is_string($priority) && TicketPriority::tryFrom($priority) !== null) {
            $query->where('priority', $priority);
        }

        $category = $filters['category'] ?? null;
        if (is_string($category) && TicketCategory::tryFrom($category) !== null) {
            $query->where('category', $category);
        }

        $assignment = $filters['assignment'] ?? null;
        if ($user->isStaff()) {
            if ($assignment === 'mine') {
                $query->where('assignee_id', $user->id);
            } elseif ($assignment === 'unassigned') {
                $query->whereNull('assignee_id');
            }
        }

        return $query;
    }
}
