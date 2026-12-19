# Ticket Manager 🎫

Sistema de gerenciamento de tickets de suporte feito em Laravel: abertura de chamados, atribuição a responsáveis, prioridades, status, comentários e uma página de relatórios.

## Funcionalidades

- Autenticação completa (cadastro, login, recuperação de senha e verificação de e-mail, via Laravel Breeze)
- CRUD de tickets com título, descrição, solicitante, responsável, status e prioridade
- Atribuir ticket para si mesmo ou para outro usuário
- Comentários nos tickets (criar, editar e excluir)
- Página de relatórios e endpoint de dados (`/data`)
- Papéis de usuário (modelo `Role`) e perfil editável

## Stack

- **PHP 8.2+ / Laravel 11** (Blade + Eloquent)
- **Tailwind CSS** no front, com **Vite** para build
- **SQLite** como banco padrão (configurável no `.env`)

## Como rodar

```bash
git clone https://github.com/christoffer1009/ticket-manager.git
cd ticket-manager
composer install
npm install
cp .env.example .env
php artisan key:generate
php artisan migrate
npm run build
php artisan serve
```

Para desenvolvimento com hot reload dos assets, rode `npm run dev` em outro terminal.

## Status

Projeto de 2024, mantido como registro de portfólio. Um remake com stack moderna está planejado; este repositório guarda a versão original em Laravel PHP.
