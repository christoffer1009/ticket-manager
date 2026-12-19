# ADR 0004 — Atualizações em tempo real com Laravel Reverb, Toasts (Sonner) e Tema Light/Dark (shadcn/ui)

- **Data:** 2026-12-18
- **Status:** Aceita

## Contexto
Com múltiplos usuários usando o help desk ao mesmo tempo (técnicos triando a fila `/tickets` e clientes acompanhando `/tickets/{ticket}`), era necessário recarregar manualmente a página para enxergar novos tickets, mudanças de status e comentários feitos por terceiros. Além disso, o feedback visual usava apenas um banner fixo no topo e a UI não oferecia alternância de tema Light/Dark nem primitivos reutilizáveis padronizados.

## Decisão
1. **Tempo real com Laravel Reverb + Laravel Echo (`pusher-js`):**
   - 4 canais privados protegidos por RBAC em `routes/channels.php`: `staff.tickets`, `client.{userId}.tickets`, `tickets.{ticket}` e `tickets.{ticket}.staff`.
   - **Isolamento estrito de notas internas:** `CommentPosted` com `is_internal = true` transmite **apenas** em `tickets.{ticket}.staff`; clientes não autorizam nesse canal (provado em `RealtimeBroadcastingTest`).
   - **Payload leve + Inertia partial reload:** eventos carregam apenas metadados seguros (`ticket_id`, `summary`, `actor_id`, `actor_name`), e o cliente chama `router.reload({ only: [...] })` para buscar os dados autorizados pelas Policies/scopes.
   - **Resiliência:** `TicketService::safeDispatch()` captura falhas de conexão caso o Reverb esteja fora do ar, registrando warning no log sem derrubar a requisição HTTP.
2. **Feedback visual com Sonner (`sonner`):**
   - `FlashToaster` converte mensagens `flash.success`/`flash.error` do Laravel em toasts animados sincronizados com o tema ativo; eventos WebSocket de terceiros (`actor_id !== user.id`) também disparam toasts informativos sem duplicar o feedback da própria ação.
3. **Sistema de componentes estilo shadcn/ui + Tema Light/Dark:**
   - Tokens CSS semânticos (`--background`, `--card`, `--foreground`, `--muted`, `--border`, `--primary`, `--destructive`) em Tailwind CSS v4 com primitivos em `resources/js/components/ui/` (`Button`, `Card`, `Input`, `Textarea`, `Select`, `Label`, `Dialog`, `ThemeToggle`).
   - Script inline no `<head>` (`app.blade.php`) aplica a classe `.dark` antes da pintura inicial para eliminar *flash* branco ao recarregar.

## Alternativas consideradas
- **Inertia `usePoll` (polling HTTP):** mais simples de operar, porém com latência de 5–10s e sem exercitar arquitetura de WebSockets + autorização de canais privados.
- **Pusher SaaS externo:** elimina o processo `reverb:start`, mas adiciona dependência de credenciais de terceiros para rodar localmente.

## Consequências
- **Positivas:** colaboração em tempo real com RBAC mantido de ponta a ponta, excelente material para entrevistas sobre segurança em WebSockets, UX moderna em Light e Dark mode.
- **Trade-offs:** exige rodar o processo `php artisan reverb:start` (já orquestrado no `docker-compose.yml`) e proxy WebSocket em produção.
