import type { OrgRole } from "@devflow/shared";
import { hasAtLeastRole } from "@devflow/shared";
import {
  SDLC_STAGES,
  getStage,
  type StageDefinition,
  type StageKey,
  type StepStatus,
  type WorkflowScope,
} from "./stages";

export interface WorkflowStepState {
  key: StageKey;
  status: StepStatus;
  approvedByRole?: OrgRole;
  comment?: string;
}

export function createInitialSteps(scope: WorkflowScope): WorkflowStepState[] {
  const stages = SDLC_STAGES.filter((stage) => stage.requiredFor.includes(scope));
  return stages.map((stage, index) => ({
    key: stage.key,
    status: index === 0 ? "RUNNING" : "PENDING",
  }));
}

export function currentStep(
  steps: readonly WorkflowStepState[],
): WorkflowStepState | undefined {
  return steps.find(
    (step) => step.status === "RUNNING" || step.status === "WAITING_FOR_APPROVAL",
  );
}

export function assertCanApprove(
  step: WorkflowStepState,
  role: OrgRole,
): void {
  const definition: StageDefinition = getStage(step.key);
  if (!hadReachedApproval(step)) {
    throw new Error(
      `Stage "${definition.name}" is not waiting for approval (current status: ${step.status}).`,
    );
  }
  if (!hasAtLeastRole(role, definition.minimumApproverRole)) {
    throw new Error(
      `Role ${role} cannot approve "${definition.name}". Minimum role is ${definition.minimumApproverRole}.`,
    );
  }
}

function hadReachedApproval(step: WorkflowStepState): boolean {
  return step.status === "RUNNING" || step.status === "WAITING_FOR_APPROVAL";
}

export interface ApplyDecisionResult {
  steps: WorkflowStepState[];
  workflowComplete: boolean;
  nextStage?: StageDefinition;
}

/**
 * Apply a human decision to the current stage and move the workflow forward or
 * back. Pure function so the API layer can persist the result transactionally.
 */
export function applyStageDecision(
  steps: readonly WorkflowStepState[],
  stageKey: StageKey,
  decision: "APPROVED" | "CHANGES_REQUESTED",
  role: OrgRole,
  comment?: string,
): ApplyDecisionResult {
  const index = steps.findIndex((step) => step.key === stageKey);
  if (index === -1) {
    throw new Error(`Stage ${stageKey} is not part of this workflow.`);
  }

  const target = steps[index]!;
  assertCanApprove(target, role);

  const updated = steps.map((step) => ({ ...step }));

  if (decision === "APPROVED") {
    updated[index] = {
      ...target,
      status: "COMPLETED",
      approvedByRole: role,
      ...(comment === undefined ? {} : { comment }),
    };

    const next = updated[index + 1];
    if (!next) {
      return { steps: updated, workflowComplete: true };
    }

    next.status = "RUNNING";
    return {
      steps: updated,
      workflowComplete: false,
      nextStage: getStage(next.key),
    };
  }

  // Changes requested: fail the current stage and return to it for rework.
  updated[index] = {
    ...target,
    status: "RUNNING",
    ...(comment === undefined ? {} : { comment }),
  };
  return { steps: updated, workflowComplete: false, nextStage: getStage(target.key) };
}

export function progressPercent(steps: readonly WorkflowStepState[]): number {
  if (steps.length === 0) return 0;
  const completed = steps.filter((step) => step.status === "COMPLETED").length;
  return Math.round((completed / steps.length) * 100);
}

export function workflowStatusFromSteps(
  steps: readonly WorkflowStepState[],
): "PENDING" | "RUNNING" | "WAITING_FOR_APPROVAL" | "COMPLETED" | "FAILED" | "CANCELLED" {
  if (steps.length === 0) return "PENDING";
  if (steps.every((step) => step.status === "COMPLETED")) return "COMPLETED";
  if (steps.some((step) => step.status === "FAILED")) return "FAILED";
  if (steps.some((step) => step.status === "CANCELLED")) return "CANCELLED";
  if (steps.some((step) => step.status === "WAITING_FOR_APPROVAL")) {
    return "WAITING_FOR_APPROVAL";
  }
  return "RUNNING";
}
