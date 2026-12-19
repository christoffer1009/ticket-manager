<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            $table->timestamp('sla_breached_notified_at')->nullable()->after('sla_due_at');
            $table->index(['status', 'sla_due_at', 'sla_breached_notified_at'], 'tickets_sla_escalation_index');
        });
    }

    public function down(): void
    {
        Schema::table('tickets', function (Blueprint $table) {
            $table->dropIndex('tickets_sla_escalation_index');
            $table->dropColumn('sla_breached_notified_at');
        });
    }
};
