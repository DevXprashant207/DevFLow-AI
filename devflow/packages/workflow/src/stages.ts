import type { OrgRole } from "@devflow/shared";

export const WORKFLOW_SCOPES = ["backend", "frontend", "fullstack"] as const;
export type WorkflowScope = (typeof WORKFLOW_SCOPES)[number];

export const STAGE_KEYS = [
  "REQUIREMENT_ANALYSIS",
  "PRD_REVIEW",
  "HIGH_LEVEL_DESIGN",
  "HLD_REVIEW",
  "LOW_LEVEL_DESIGN",
  "LLD_REVIEW",
  "PLANNING",
  "IMPLEMENTATION",
  "CODE_REVIEW",
  "QA_VALIDATION",
] as const;

export type StageKey = (typeof STAGE_KEYS)[number];

export const WORKFLOW_STATUSES = [
  "PENDING",
  "RUNNING",
  "WAITING_FOR_APPROVAL",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

export type WorkflowStatus = (typeof WORKFLOW_STATUSES)[number];

export const STEP_STATUSES = [
  "PENDING",
  "RUNNING",
  "WAITING_FOR_APPROVAL",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

export type StepStatus = (typeof STEP_STATUSES)[number];

export interface StageDefinition {
  key: StageKey;
  order: number;
  name: string;
  shortName: string;
  description: string;
  skill: string;
  artifacts: readonly string[];
  /** Which sides of the stack this stage must cover for a given workflow scope. */
  requiredFor: readonly WorkflowScope[];
  requiresHumanApproval: boolean;
  minimumApproverRole: OrgRole;
}

export const SDLC_STAGES: readonly StageDefinition[] = [
  {
    key: "REQUIREMENT_ANALYSIS",
    order: 1,
    name: "Requirement Analysis",
    shortName: "Requirements",
    description:
      "Turn the raw product request into a complete, testable PRD with personas, flows, edge cases and acceptance criteria.",
    skill: "prd-generator-split",
    artifacts: ["product-requirements.md", "traceability.md"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "ENGINEERING_LEAD",
  },
  {
    key: "PRD_REVIEW",
    order: 2,
    name: "PRD Review",
    shortName: "PRD Review",
    description:
      "Audit the PRD for ambiguity, missing edge cases, security gaps and feasibility before any design work begins.",
    skill: "prd-reviewing",
    artifacts: ["prd-review.md"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "ENGINEERING_LEAD",
  },
  {
    key: "HIGH_LEVEL_DESIGN",
    order: 3,
    name: "High-Level Design",
    shortName: "HLD",
    description:
      "Design the unified system: components, boundaries, sequence flows, data lifecycle and the technology stack.",
    skill: "system-hld-designer",
    artifacts: ["hld.md", "tech-stack.md"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "ENGINEERING_LEAD",
  },
  {
    key: "HLD_REVIEW",
    order: 4,
    name: "HLD Review",
    shortName: "HLD Review",
    description:
      "Red-team the architecture for scalability bottlenecks, security gaps and maintainability risks.",
    skill: "hld-reviewer",
    artifacts: ["hld-review.md"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "ENGINEERING_LEAD",
  },
  {
    key: "LOW_LEVEL_DESIGN",
    order: 5,
    name: "Low-Level Design",
    shortName: "LLD",
    description:
      "Specify schemas, API contracts, component state and error handling for every layer in scope.",
    skill: "backend-lld-architect + frontend-lld-designer",
    artifacts: ["lld-backend.md", "lld-frontend.md", "lld.md"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "ENGINEERING_LEAD",
  },
  {
    key: "LLD_REVIEW",
    order: 6,
    name: "LLD Review",
    shortName: "LLD Review",
    description:
      "Verify API definitions, state mutations and data integrity line by line against the approved HLD.",
    skill: "lld-reviewer + frontend-lld-review",
    artifacts: ["lld-review.md"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "ENGINEERING_LEAD",
  },
  {
    key: "PLANNING",
    order: 7,
    name: "Planning",
    shortName: "Planning",
    description:
      "Break the approved design into atomic tasks with explicit dependencies, file targets and execution order.",
    skill: "edited-plan-skill",
    artifacts: ["planning.md", "tasks.json"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "ENGINEERING_LEAD",
  },
  {
    key: "IMPLEMENTATION",
    order: 8,
    name: "Implementation",
    shortName: "Build",
    description:
      "Implement every approved task in an isolated sandbox and open a reviewable change set.",
    skill: "trading-platform-coding",
    artifacts: [],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "DEVELOPER",
  },
  {
    key: "CODE_REVIEW",
    order: 9,
    name: "Code & Architecture Review",
    shortName: "Code Review",
    description:
      "Inspect the change set for bugs, security risks, incomplete tasks and drift from the approved design.",
    skill: "code-reviewer",
    artifacts: ["review.md"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "DEVELOPER",
  },
  {
    key: "QA_VALIDATION",
    order: 10,
    name: "QA & Browser Validation",
    shortName: "QA",
    description:
      "Execute automated tests and browser validation against every acceptance criterion in the PRD.",
    skill: "full-stack-test-suite",
    artifacts: ["test-report.md", "browser-report.md"],
    requiredFor: ["backend", "frontend", "fullstack"],
    requiresHumanApproval: true,
    minimumApproverRole: "QA",
  },
] as const;

export function getStage(key: StageKey): StageDefinition {
  const stage = SDLC_STAGES.find((candidate) => candidate.key === key);
  if (!stage) {
    throw new Error(`Unknown SDLC stage: ${key}`);
  }
  return stage;
}

export function getStagesForScope(scope: WorkflowScope): readonly StageDefinition[] {
  return SDLC_STAGES.filter((stage) => stage.requiredFor.includes(scope));
}
