# CLAUDE.md

Guidance for Claude Code (and humans) working in this repository.

**Focus Sash** — Pokémon VGC tournament preparation multitool (Pokémon Champions, regulations M-D and M-C: megas, no tera).
Scope: auth + 2 roles, pagination/filtering, OpenAPI, ≥5 unit / ≥3 integration tests, migrations,
async messaging, Docker Compose, README with ERD.

## Commands

```bash
pnpm install
pnpm infra:up            # postgres (5440) + rabbitmq (5672, UI 15672) via docker compose
pnpm db:migrate          # apply drizzle migrations to DATABASE_URL
pnpm dev                 # turbo: api (4000), web (3000), worker, package watchers
pnpm lint | typecheck | test | build | prettier
pnpm db:generate --name <change>   # after editing packages/db/src/schema
docker compose up --build          # everything in containers
pnpm storybook                     # packages/ui stories (:6006); every story is rendered by its tests
pnpm test:e2e                      # Playwright (apps/e2e) against the running stack (pnpm dev)
```

Integration tests (`apps/api/test`, `apps/worker/test`) start their own Postgres (and RabbitMQ for the API) with
Testcontainers — Docker must be running.

## Verifying changes

Verify with `pnpm lint`, `pnpm typecheck` and `pnpm test` (plus `curl` against the API when useful).
**Do not use the browser preview tool** (no `preview_start`, browser automation or screenshots): the user
tests UI flows themselves. Say what to check in the UI instead.

## Layout

- `apps/api` — NestJS 11.2 REST API at `/api/v1`, Better Auth at `/api/auth/*`, Scalar docs at `/api/docs`.
- `apps/worker` — NestJS standalone context: RabbitMQ consumers (`@golevelup/nestjs-rabbitmq`) + cron.
- `apps/web` — Next.js 16 App Router. `/api/*` is **rewritten** to the API (same-origin cookies);
  `src/proxy.ts` only does an optimistic session-cookie redirect.
- `apps/e2e` — Playwright tests of the web app's flows; they sign up users of their own on a running stack.
- `apps/video` — the launch video, made with Remotion from the web app's own pages and captured, cleaned demo data
  (`public/`, never committed); see its README.
- `packages/contracts` — Zod schemas, enums, interfaces shared by web/api/worker (built with tsup).
- `packages/db` — Drizzle schema, SQL migrations (`drizzle/`), client, `runMigrations`.
- `packages/pasrs` — verbatim port of the PASRS sheet. **Do not change `src/lib`** (QUIRKs are intentional).
- `packages/calc` — damage calculator for Champions. **Do not change `src/engine/engine.js` below its marker**: it
  stays comparable with its source, and `LICENSE` has to stay with it.
- `packages/integrations` — clients for Pokémon Showdown, Pokepaste and Limitless (fetch + Zod + retries).
- `packages/ui` — design tokens (`globals.css`), components, React Bits wrappers (vendored in `src/react-bits`),
  Storybook stories next to the components (`*.stories.tsx`; config in `.storybook`).
- `packages/hooks` — API client, Better Auth client, TanStack Query hooks (`queries/`, `mutations/`).
- `packages/eslint-config`, `packages/tsconfig` — shared presets.

## Conventions

- Code style is enforced by `packages/eslint-config` (airbnb + typescript-eslint presets) and Prettier: tabs,
  width 100, single quotes.
- Arrow functions everywhere; NestJS classes (controllers, services, modules, guards) are the exception.
- Interfaces are prefixed with `I`. One exported symbol per file; suffixes `*.interface.ts`, `*.enum.ts`,
  `*.type.ts`, `*.schema.ts`. Enums are `as const` objects (`USER_ROLE`) + a type (`UserRole`).
- API modules: `*.controller.ts` → `*.service.ts` → `*.repository.ts`, plus `*.dto.ts` and `*.mapper.ts`.
  Services contain business rules, throw `AppError` subclasses (never HTTP exceptions) and get time from
  the injected `CLOCK`. Repositories are the only place that touches Drizzle.
- Every error response: `{ error: { code, message, details?, requestId } }`.
- Lists are `GET` with query params validated by Zod (`page`, `pageSize`, filters) and return
  `{ items, page, pageSize, total }`. `POST` for create and actions. No `QUERY` method.
- Web: all server state through TanStack Query hooks from `@focus-sash/hooks` (components never call fetch);
  tables use TanStack Table v8 (`DataTable` in `@focus-sash/ui`); forms use React Hook Form + Zod;
  mutation errors surface as sonner toasts. Pokémon sprites and move category icons are the only full-colour UI elements; type
  and palette colours (archetypes, planned teams) only tint.
- Everything in the repository is written in English (README, docs, comments, UI copy, commit messages).
- Commits: Conventional Commits (`feat:`, `fix:`, `refactor:`, `style:`, `chore:` …), enforced by commitlint.
  Work in commit-sized chunks: finish and verify one logical change, propose its commit message, and only then
  start the next one. The user commits unless they ask otherwise.
- Never commit secrets: only `.env.example` is tracked.
