<?php

namespace App\Console\Commands;

use App\Services\TicketService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Log;

class CheckTicketSlaCommand extends Command
{
    protected $signature = 'tickets:check-sla';

    protected $description = 'Detect active tickets with breached SLA deadlines and escalate them idempotently.';

    public function handle(TicketService $ticketService): int
    {
        $escalated = $ticketService->escalateBreachedSlas();

        Log::info('SLA escalation sweep completed.', [
            'escalated_count' => $escalated,
        ]);

        $this->info("SLA check complete. Escalated {$escalated} ticket(s).");

        return self::SUCCESS;
    }
}
