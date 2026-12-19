# Ticket Manager

Sistema de help desk multi-papel reconstruído em **Laravel 13 (PHP 8.3+)**, **Inertia.js v2**, **React 19**, **TypeScript (strict)** e **Pest 4** — com foco em **autorização RBAC provada por matriz de testes**, **máquina de estados explícita**, **SLA**, **audit log append-only** e **relatórios agregados em SQL**.

---

## Showcase

### Fila de suporte com KPIs, filtros e SLA (Light & Dark Mode + Reverb `Live`)
![Fila de suporte do Ticket Manager](docs/screenshots/tickets-queue.png)
![Fila de suporte em Dark Mode com indicador Live do Laravel Reverb](docs/screenshots/dark-mode-queue.png)

### Detalhes do ticket, máquina de estados, notas internas e auditoria
![Detalhes do ticket com máquina de estados e notas internas](docs/screenshots/ticket-detail.png)

### Relatórios operacionais (queries agregadas + gráfico 30 dias)
![Relatórios operacionais com gráfico de 30 dias e distribuição por status e prioridade](docs/screenshots/reports.png)

<details>
<summary>Ver tela de login com atalhos de contas demo</summary>

![Tela de login com contas demo](docs/screenshots/login.png)

</details>

---

## Arquitetura e fluxo (resumo)

Monólito modular em camadas: o Laravel 13 centraliza sessão, CSRF, validação (`FormRequests`), autorização (`Policies`) e regras de domínio (`TicketService` + `Enums`), enquanto o front-end React/TypeScript recebe props tipadas via Inertia.js v2.

```mermaid
flowchart TB
    UI["React 19 + TypeScript + shadcn/ui (Light/Dark + Sonner)"] <-->|"Inertia JSON / XHR"| MW["HandleInertiaRequests + Routes (scopeBindings)"]
    UI <-->|"WebSockets (Laravel Echo)"| WS["Laravel Reverb (6 canais RBAC + Presence)"]
    MW --> Gate["FormRequests + Policies (Ticket, Comment, User)"]
    Gate --> Ctrl["Controllers enxutos"]
    Ctrl --> Svc["TicketService (Transação + SLA + closed_at + Audit Log)"]
    Svc --> Domain["Backed Enums (UserRole, TicketStatus, TicketPriority)"]
    Svc --> DB[("SQLite / PostgreSQL 16")]
    Svc --> WS
    Svc --> Queue["TicketUpdatedNotification (ShouldQueue + #[Tries] #[Backoff])"]
    Ctrl -->|"GROUP BY (ReportController)"| DB
```

### Máquina de estados (`TicketStatus`)

```mermaid
stateDiagram-v2
    [*] --> open
    open --> in_progress
    open --> resolved
    open --> closed
    in_progress --> open
    in_progress --> resolved
    in_progress --> closed
    resolved --> in_progress
    resolved --> closed
    closed --> open : Reabrir (limpa closed_at)
```

### Principais decisões e justificativas

| Decisão | Justificativa resumida | Referência |
|---|---|---|
| **Laravel 13 + Inertia React/TS** | Tipagem estrita ponta a ponta (`tsc --noEmit`) sem duplicar contratos ou adicionar CORS/JWT de uma SPA separada. | [ADR 0001](docs/adr/0001-laravel-13-inertia-react-typescript.md) |
| **RBAC com Policies + `scopeBindings()`** | Cadastro público restrito a `client`; matriz de testes Pest 4 prova isolamento entre `admin`, `technician` e `client` (incluindo notas internas e timeline). | [ADR 0002](docs/adr/0002-rbac-policies-and-authorization-matrix.md) |
| **Backed Enums + `TicketService` transacional** | Elimina IDs mágicos, valida transições de status, deriva `closed_at` e `sla_due_at`, e grava `ticket_activities` na mesma transação. | [ADR 0003](docs/adr/0003-explicit-state-machine-and-audit-log.md) |
| **Laravel Reverb + Sonner + shadcn/ui (Light/Dark)** | Tempo real com 6 canais RBAC (incluindo Presence Channel e `users.{id}`; notas internas isoladas em `tickets.{id}.staff`), toasts visuais e tema Light/Dark sem flash. | [ADR 0004](docs/adr/0004-realtime-reverb-and-shadcn-theme.md) |
| **Relatórios com `GROUP BY` em SQL** | Substitui o loop de ~62 queries da versão 2024 por agregações portáveis (SQLite/PostgreSQL), seguras para banco vazio e tickets sem responsável. | [`ReportController`](app/Http/Controllers/ReportController.php) |

---

## Principais funcionalidades

- **Tempo real com Laravel Reverb + Presença + Notificações in-app:**
  - Fila (`/tickets`) e detalhes (`/tickets/{id}`) sincronizados em tempo real via WebSockets com indicador `Live`, toasts **Sonner** e **sino de notificações in-app** (`notifications`) atualizado pelo canal `users.{id}`.
  - **Detecção de colisão (Presence Channel):** `tickets.{id}.presence` (exclusivo para staff) exibe em tempo real quem da equipe está visualizando o ticket no momento.
- **UI estilo shadcn/ui com tema Light/Dark:** primitivos reutilizáveis (`Button`, `Card`, `Input`, `Select`, `Dialog`), tokens semânticos em Tailwind CSS v4 e alternância de tema persistida sem *flash* ao recarregar.
- **RBAC multi-papel (`admin`, `technician`, `client`):** gestão de equipe em `/users` (admin-only, sem auto-rebaixamento), escopo de fila por papel e notas internas invisíveis para clientes (conversa, audit log e canal WebSocket).
- **Ciclo de vida & escalonamento idempotente de SLA:** transições validadas pela máquina de estados, prazo de SLA por prioridade (`Critical` 4h, `High` 8h, `Medium` 24h, `Low` 72h) e comando agendado `php artisan tickets:check-sla` (a cada 5 min) com trava atômica contra alertas duplicados.
- **Audit log & notificações em fila:** histórico append-only em `ticket_activities` e `TicketUpdatedNotification` enfileirada usando PHP Attributes do Laravel 13.
- **Operação & Observabilidade enxuta:** endpoints `/health` e `/ready`, Correlation ID (`X-Request-Id`) em todas as respostas e logs estruturados (`LOG_CHANNEL=json`), Dockerfile multi-stage não-root, `docker-compose.yml` com PostgreSQL 16 + Reverb e CI no GitHub Actions testando **SQLite + PostgreSQL 16**.

---

## Como rodar localmente

**Requisitos:** PHP 8.3+, Composer 2, Node.js 22+.

```bash
composer install && npm install
cp .env.example .env && touch database/database.sqlite && php artisan key:generate
php artisan migrate --seed && npm run build && php artisan serve
```

Para ativar atualizações em tempo real via WebSockets localmente, rode o servidor Reverb em outro terminal:

```bash
php artisan reverb:start
```

Para disparar a varredura idempotente de SLA manualmente (em produção rode `php artisan schedule:work` ou cron):

```bash
php artisan tickets:check-sla
```

Acesse `http://localhost:8000`. Para hot reload durante o desenvolvimento, rode `npm run dev` em paralelo.

### Ou via Docker Compose (PostgreSQL 16 + Reverb)

```bash
docker compose up --build
```

### Contas demo (`DatabaseSeeder` idempotente)

| Papel | E-mail | Senha |
|---|---|---|
| **Admin** | `admin@ticketmanager.test` | `password` |
| **Technician** | `tech@ticketmanager.test` | `password` |
| **Client** | `client@ticketmanager.test` | `password` |

> Com `APP_DEMO_MODE=true` no `.env`, a tela de login oferece preenchimento em 1 clique para testar cada papel.

---

## Qualidade, testes e CI

```bash
php artisan test          # Suíte Pest 4 (75 testes / 307 asserções)
vendor/bin/pint --test    # Padronização de código PHP (Laravel Pint)
npm run typecheck         # Verificação TypeScript strict (tsc --noEmit)
npm run build             # Build de produção (Vite 8 + Tailwind CSS v4)
```

Pipeline automatizada em [`.github/workflows/ci.yml`](.github/workflows/ci.yml) executa testes tanto em **SQLite** quanto em **PostgreSQL 16** real.

---

## O que mudou em relação à versão original de 2024 (`main`)

| Problema na v2024 | Correção nesta versão (`remake/laravel-13`) |
|---|---|
| Cadastro público permitia auto-promoção a `technician` | `/register` força `UserRole::Client`; gestão de papéis apenas em `/users` (coberto por teste de regressão) |
| Bypass na `CommentPolicy` permitia comentar em qualquer ticket | Autorização corrigida para `[Comment::class, $ticket]` + `Route::scopeBindings()` + testes IDOR |
| `$closedAt` indefinida no update + `closed_at` aceito no `store` | Máquina de estados em `TicketStatus` + `TicketService` derivando `closed_at` automaticamente |
| `/profile` em branco e 4 redirects para `route('dashboard')` inexistente | UI completa em React/Inertia (`Profile/Edit`) + shadcn/ui Light/Dark + toasts Sonner + sino de notificações |
| Sem atualização em tempo real, presença ou automação de SLA | **Laravel Reverb** (6 canais RBAC incluindo Presence Channel) + `tickets:check-sla` idempotente |
| Relatório com ~62 queries em loop e crash com `assignee_id = null` | Queries SQL agregadas (`GROUP BY`) + gráfico SVG com eixo inteiro sem CDN |
| IDs mágicos, N+1 na listagem e paginação perdendo filtros | PHP Backed Enums, eager loading (`with`), `withQueryString()` e FKs com `cascadeOnDelete`/`nullOnDelete` |
| Zero testes de domínio, sem CI, sem observabilidade e sem Docker | 75 testes Pest 4 (SQLite + PostgreSQL 16 no CI), `X-Request-Id` + logs JSON, Pint, TS strict, Docker Compose + Reverb e 4 ADRs |
