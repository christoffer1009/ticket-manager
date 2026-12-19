# ADR 0001 — Laravel 13 (PHP 8.3+) com Inertia.js, React e TypeScript

- **Data:** 2026-12-18
- **Status:** Aceita

## Contexto
A versão original de 2024 usava Laravel 11 + Blade + Chart.js/Font Awesome via CDN. Havia acoplamento entre Blade layouts incompatíveis (que deixou `/profile` em branco), lógica duplicada entre views e controllers e nenhuma checagem estática de tipos no front-end.

## Decisão
Reconstruir a aplicação em **Laravel 13 (PHP 8.3+)** com **Inertia.js v2 + React 19 + TypeScript (strict) + Tailwind CSS v4 + Vite 8**, mantendo um monólito modular com roteamento, sessão, CSRF e autorização centralizados no Laravel.

## Alternativas consideradas
1. **Manter Blade + Alpine.js:** menor mudança inicial, mas sem tipagem ponta a ponta para props/formulários e menos expressivo para demonstrar domínio full-stack TypeScript.
2. **Separar em SPA React + API REST (Sanctum):** adiciona complexidade de CORS, refresh tokens e duplicação de contratos sem ganho real para um help desk interno/web.
3. **Frameworks experimentais (betas em Go/Rust):** alto risco de breaking changes e menor aderência ao ecossistema Laravel de produção.

## Consequências
- **Positivas:** tipagem estrita (`tsc --noEmit`), zero dependências de CDN externas, build rápido com Vite 8, testes de integração validando os componentes Inertia diretamente via `AssertableInertia`.
- **Trade-offs:** exige build Node/Vite no CI e na imagem Docker (resolvido via multi-stage Dockerfile).
