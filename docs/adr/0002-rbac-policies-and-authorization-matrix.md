# ADR 0002 — RBAC com Policies tipadas e matriz de testes papel×ação

- **Data:** 2026-12-18
- **Status:** Aceita

## Contexto
Na versão original de 2024 havia três falhas graves de controle de acesso:
1. O cadastro público (`/register`) permitia escolher o papel `technician`, expondo tickets de todos os clientes a qualquer visitante.
2. `CommentController::store` chamava `$this->authorize('create', $ticket)`, resolvendo `TicketPolicy::create` (sempre `true`) em vez de `CommentPolicy::create`, permitindo IDOR em comentários.
3. Atribuições validavam apenas `exists:users,id`, aceitando clientes como responsáveis por tickets, e rotas de comentários não validavam se o comentário pertencia ao ticket da URL.

## Decisão
1. Substituir a tabela/IDs mágicos de papéis pelo Enum tipado `App\Enums\UserRole` (`admin`, `technician`, `client`) armazenado na coluna indexada `users.role`.
2. Restringir `/register` estritamente a `UserRole::Client`; criação e promoção de equipe acontecem apenas em `/users`, protegido por `UserPolicy` (incluindo proteção contra auto-rebaixamento do admin).
3. Centralizar regras em `TicketPolicy`, `CommentPolicy` e `UserPolicy`, aplicar `Route::scopeBindings()` nas rotas aninhadas de comentários e validar `assignee_id` apenas contra papéis de staff.
4. Provar toda a fronteira de segurança com uma **matriz de testes Pest 4 papel×ação** (`TicketAuthorizationMatrixTest` e `CommentAuthorizationMatrixTest`).

## Consequências
- **Positivas:** toda regressão de permissão ou IDOR quebra imediatamente no CI; notas internas (`is_internal`) ficam isoladas tanto na escrita quanto na leitura (`Comment::scopeVisibleTo`).
- **Trade-offs:** papéis são fixos no enum; para RBAC dinâmico com permissões granulares por tenant, seria necessário evoluir para tabelas de permissões.
