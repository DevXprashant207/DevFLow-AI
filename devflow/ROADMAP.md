# DevFlow AI — Roadmap

The MVP is delivered phase by phase. Each phase must be runnable and verifiable before the next begins.

## Phase 1 — Product Foundation ✅ Complete

- [x] Monorepo, TypeScript config, shared tooling
- [x] User, organization, membership and role model
- [x] Cookie/JWT authentication with bcrypt hashing
- [x] Organization and project workspaces
- [x] Dashboard metrics, projects and activity feed
- [x] Embedded 10-stage SDLC workflow with approval gates
- [x] Prisma schema for the full MVP domain
- [x] Seed data and demo account
- [x] Landing, auth, dashboard, projects and project workflow UI
- [x] Typecheck, unit tests and production web build

**Exit criteria:** a team can register, create an organization, create a project, and see a workflow sitting at its first human gate.

## Phase 2 — Requirement Intelligence ✅ Complete

- [x] PRD/document upload and storage (Markdown / plain text)
- [x] Extraction of functional and non-functional requirements
- [x] Acceptance-criteria generation and inferred-criteria flagging
- [x] Ambiguity, missing-criteria and edge-case detection
- [x] Requirement review, edit and approval UI
- [x] Wire Requirement Analysis and PRD Review stages to real artifacts
- [x] Readiness checklist enforced on gate approval, with a locked approved baseline

The extractor is deterministic and local so the phase runs without an external model. The `@devflow/requirements` boundary is designed to be swapped for an LLM provider without changing the API or UI.

**Exit criteria:** a PRD becomes an approved, structured requirement set with traceable human sign-off. ✅ Met.

## Phase 3 — Planning Engine

- [ ] Epic and task generation from approved requirements
- [ ] Dependency graph and sequencing
- [ ] Complexity and risk estimation
- [ ] Task approval interface
- [ ] Implementation-plan stage artifacts

**Exit criteria:** approved requirements produce an approved, dependency-aware task plan.

## Phase 4 — Workflow Engine

- [ ] Durable workflow state machine and background runner
- [ ] Agent orchestration and hand-offs between stages
- [ ] Approval checkpoints integrated with the runner
- [ ] Retry, failure and cancellation handling
- [ ] Execution logs and audit trail UI

**Exit criteria:** workflows execute autonomously between gates and recover from failures.

## Phase 5 — Coding Sandbox

- [ ] Docker-based isolated execution
- [ ] Repository cloning and analysis
- [ ] AI task implementation
- [ ] Test execution and result capture
- [ ] Code-review and QA stage artifacts

**Exit criteria:** an approved task produces a tested change set inside a disposable sandbox.

## Phase 6 — GitHub PR Integration

- [ ] GitHub App installation and repository linking
- [ ] Feature branch creation
- [ ] Commit and push with least privilege
- [ ] Pull-request creation and status sync
- [ ] Review results surfaced in DevFlow AI

**Exit criteria:** approved work lands as a reviewable pull request in the team's repository, never auto-merged.

## Phase 7 — Production Readiness

- [ ] Security review and hardening
- [ ] Error handling and rate limits
- [ ] Logs, metrics and audit trails
- [ ] Deployment and environment configuration
- [ ] End-to-end tests
- [ ] Polished demo project

**Exit criteria:** the MVP is deployable, observable and demonstrable end to end.

## Explicitly out of scope for the MVP

- Autonomous production deployment
- Fully autonomous architecture decisions
- Multi-repository orchestration
- Billing and marketplace integrations
