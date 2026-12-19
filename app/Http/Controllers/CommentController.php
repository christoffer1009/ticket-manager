<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreCommentRequest;
use App\Http\Requests\UpdateCommentRequest;
use App\Models\Comment;
use App\Models\Ticket;
use App\Services\TicketService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\RedirectResponse;

class CommentController extends Controller
{
    use AuthorizesRequests;

    public function __construct(
        private readonly TicketService $ticketService,
    ) {}

    public function store(StoreCommentRequest $request, Ticket $ticket): RedirectResponse
    {
        $this->authorize('create', [Comment::class, $ticket]);

        $this->ticketService->addComment(
            $ticket,
            $request->user(),
            $request->validated('body'),
            $request->boolean('is_internal'),
        );

        return redirect()
            ->route('tickets.show', $ticket)
            ->with('success', $request->boolean('is_internal') ? 'Internal note added.' : 'Comment posted.');
    }

    public function update(UpdateCommentRequest $request, Ticket $ticket, Comment $comment): RedirectResponse
    {
        $this->authorize('update', $comment);

        $comment->update([
            'body' => $request->validated('body'),
        ]);

        return redirect()
            ->route('tickets.show', $ticket)
            ->with('success', 'Comment updated.');
    }

    public function destroy(Ticket $ticket, Comment $comment): RedirectResponse
    {
        $this->authorize('delete', $comment);

        $comment->delete();

        return redirect()
            ->route('tickets.show', $ticket)
            ->with('success', 'Comment deleted.');
    }
}
