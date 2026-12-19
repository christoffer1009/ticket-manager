# ADR 0003 — Máquina de estados explícita, SLA determinístico e audit log append-only

- **Data:** 2026-12-18
- **Status:** Aceita

## Contexto
Na versão de 2024, `TicketController::update` manipulava `status_id === 3` com comparações frouxas/estritas misturadas, deixava `$closedAt` indefinida quando o status não mudava (causando 500) e aceitava `closed_at` diretamente do request no `store`.

## Decisão
1. Modelar o ciclo de vida no enum `App\Enums\TicketStatus` (`open`, `in_progress`, `resolved`, `closed`) com o método `canTransitionTo(TicketStatus $next)` validado em `UpdateTicketRequest` e no `TicketService`.
2. Derivar `closed_at` exclusivamente das transições de entrada e saída de `closed` dentro do `TicketService`, nunca aceitando o campo via input HTTP.
3. Calcular `sla_due_at` automaticamente a partir de `TicketPriority::slaHours()` (`critical`: 4h, `high`: 8h, `medium`: 24h, `low`: 72h).
4. Registrar todas as mudanças relevantes em `ticket_activities` (tabela append-only sem `updated_at`) dentro da mesma transação de banco.

## Consequências
- **Positivas:** transições inválidas (ex.: `closed` → `resolved`) são rejeitadas de forma previsível; a UI só exibe transições permitidas; o histórico de auditoria é confiável e rastreável.
- **Trade-offs:** o prazo de SLA usa horas corridas (24×7); suporte a horário comercial/feriados exigiria uma tabela de calendário operacional.
