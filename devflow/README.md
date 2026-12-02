# DevFlow AI

AI-powered SDLC automation for startup engineering teams. DevFlow AI turns product requirements into approved engineering plans, isolated implementations, tested code and reviewable pull requests — while humans keep control of every critical decision.

This repository is the product. The standalone `sdlc-workflow` capability lives outside this app and is **not** the process used to build it; its concepts are embedded into the product through `packages/workflow`.

## Status

**Phases 1–2 are implemented and verified.**

Phase 1 — Product Foundation:

- Email/password authentication with HTTP-only cookie sessions (JWT).
- Organizations with role-based membership (`OWNER`, `ADMIN`, `ENGINEERING_LEAD`, `DEVELOPER`, `QA`).
- Project workspaces scoped to an organization.
- Dashboard with delivery metrics, projects and activity.
- Embedded 10-stage SDLC workflow with human approval gates.
- Full database schema for the MVP (requirements, planning, agents, PRs, logs, audit).

Phase 2 — Requirement Intelligence:

- PRD upload (Markdown / plain text) with stored source documents.
- Deterministic local extraction of functional and non-functional requirements, MoSCoW priority and acceptance criteria, replaceable by an LLM provider later.
- Automated pre-review: inferred criteria, missing acceptance criteria, missing edge-case coverage and empty sections.
- Per-requirement human review: edit, approve or reject with reviewer notes.
- Generated `product-requirements.md`, `traceability.md` and `prd-review.md` artifacts.
- Requirement Analysis and PRD Review gates are wired to real readiness checks; approval is blocked until the checklist passes, and the approved baseline is locked to the workflow.

AI code generation, sandbox execution and GitHub integration are intentionally deferred to later phases. See [ROADMAP.md](./ROADMAP.md).

## Stack

| Layer | Choice |
| --- | --- |
| Web | Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS |
| API | Fastify 5, TypeScript, Zod, REST |
| Auth | Cookie-based JWT (`jose`) + bcrypt password hashing |
| Data | PostgreSQL 16 (Docker) + Prisma 6 |
| Monorepo | pnpm workspaces |
| Tests | Vitest (workflow engine, requirements extractor + API), `node --test` where applicable |

## Repository layout

```
devflow/
├── apps/
│   ├── api/                  # Fastify REST API (/v1)
│   └── web/                  # Next.js app (proxies /api -> /v1)
├── packages/
│   ├── db/                   # Prisma schema, client, seed
│   ├── requirements/         # PRD extraction + artifact builders
│   ├── shared/               # Roles, Zod schemas, API envelope types
│   └── workflow/             # Embedded 10-stage SDLC engine
├── docker-compose.yml        # PostgreSQL 16
└── .env.example
```

## Quickstart

Requirements: Node 20+, pnpm 9+, Docker running.

```bash
cp .env.example .env
pnpm install

pnpm db:up            # start PostgreSQL
pnpm db:generate      # generate Prisma client
pnpm db:migrate       # create/apply migrations
pnpm db:seed          # demo user, org, project, workflow

pnpm dev              # API on :4000, web on :3000
```

Open http://localhost:3000 and sign in with:

```
demo@devflow.ai / Demo1234!
```

The web app rewrites `/api/*` to the API's `/v1/*`, so the browser only talks to `localhost:3000` and cookies stay same-origin.

## Scripts

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Run API and web together |
| `pnpm dev:api` / `pnpm dev:web` | Run one service |
| `pnpm build` | Build all packages |
| `pnpm typecheck` | Strict TypeScript across the workspace |
| `pnpm test` | Unit tests (workflow engine, API) |
| `pnpm db:up` / `pnpm db:down` | Start/stop PostgreSQL |
| `pnpm db:migrate` | `prisma migrate dev` |
| `pnpm db:seed` | Seed demo data |
| `pnpm db:studio` | Prisma Studio |

## The embedded workflow

`packages/workflow` defines ten scope-aware stages. Each stage declares its skill, artifacts and minimum approver role. Transitions are deterministic and enforced server-side:

1. Requirement Analysis
2. PRD Review
3. High-Level Design
4. Low-Level Design
5. Implementation Plan
6. Backend / Frontend Implementation
7. Code Review
8. Test Execution
9. QA Verification
10. PR Creation

Rules enforced by `applyStageDecision`:

- A stage only advances when it is `RUNNING` / `WAITING_FOR_APPROVAL`.
- The approver must meet the stage's minimum role.
- `CHANGES_REQUESTED` keeps the stage open and blocks downstream work.
- Every decision is written to `Approval` and `Activity`.
- Requirement Analysis and PRD Review additionally require the requirements readiness checklist to pass.

## Requirement intelligence

The `/projects/:projectId/requirements` workspace drives the first two gates:

1. Upload or paste a PRD. Only the source document is stored; no requirement is invented without the PRD.
2. Run extraction. `@devflow/requirements` parses headings, requirement IDs, priorities, acceptance criteria and non-functional hints deterministically.
3. Review every statement. Editing a requirement resets it to `DRAFT` and regenerates the baseline artifacts.
4. Approve or reject each requirement. Approvals record the reviewer and timestamp.
5. Generate the PRD review artifact once every requirement has a decision.
6. Approve the Requirement Analysis and PRD Review gates on the workflow board. The checklist is enforced server-side; approval returns `422` with the missing items if anything is unresolved.

Once Requirement Analysis is approved, the baseline is locked to that workflow. Requesting changes on the gate resets the affected requirements and removes the PRD review artifact so it must be regenerated.

## API surface

```
GET    /v1/health
POST   /v1/auth/register
POST   /v1/auth/login
POST   /v1/auth/logout
GET    /v1/auth/me

GET    /v1/organizations
POST   /v1/organizations
GET    /v1/organizations/:organizationId
GET    /v1/organizations/:organizationId/projects
POST   /v1/organizations/:organizationId/projects
GET    /v1/organizations/:organizationId/activity

GET    /v1/projects/:projectId
PATCH  /v1/projects/:projectId

GET    /v1/projects/:projectId/workflow
POST   /v1/projects/:projectId/workflow
POST   /v1/workflows/:workflowId/stages/:stageKey/decision

GET    /v1/projects/:projectId/documents
POST   /v1/projects/:projectId/documents
GET    /v1/documents/:documentId
GET    /v1/projects/:projectId/requirements
POST   /v1/projects/:projectId/requirements/extract
POST   /v1/projects/:projectId/requirements/review
PATCH  /v1/requirements/:requirementId
POST   /v1/requirements/:requirementId/decision

GET    /v1/dashboard
```

All responses use `{ "data": ... }` on success and `{ "error": { code, message, details? } }` on failure.

## Environment

See `.env.example`. Key variables:

- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — at least 32 characters
- `API_PORT` (default `4000`), `WEB_ORIGIN` (default `http://localhost:3000`)
- `API_INTERNAL_URL` — used by the web server to reach the API (default `http://localhost:4000`)

## Design principles

- **Human approval by design.** Artifacts never count as approval.
- **Organization isolation.** Every project, execution and approval is scoped to a workspace.
- **Least privilege.** Roles gate project creation and stage approval.
- **Honest UI.** Counters for agents and PRs are wired now but labelled as later-phase features.
- **Local-first.** Everything runs on a laptop with Docker and pnpm.
