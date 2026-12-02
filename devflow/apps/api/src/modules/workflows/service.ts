import { prisma } from "@devflow/db";
import type { ApprovalDecision, Workflow, WorkflowStep } from "@devflow/db";
import { requireOrganizationMembership } from "../../lib/access.js";
import { Errors } from "../../lib/errors.js";
import { assertStageReadyForApproval } from "../requirements/service.js";
import {
  SDLC_STAGES,
  applyStageDecision,
  getStagesForScope,
  type StageKey,
  type WorkflowScope,
  type WorkflowStepState,
} from "@devflow/workflow";

type WorkflowWithSteps = Workflow & { steps: WorkflowStep[] };

export function serializeWorkflow(workflow: WorkflowWithSteps) {
  const scope = workflow.scope as WorkflowScope;
  const stages = getStagesForScope(scope);
  const stepByKey = new Map(workflow.steps.map((step) => [step.stageKey, step]));
  const completed = workflow.steps.filter(
    (step) => step.status === "COMPLETED",
  ).length;

  return {
    id: workflow.id,
    projectId: workflow.projectId,
    scope,
    status: workflow.status,
    currentStageKey: workflow.currentStageKey,
    startedAt: workflow.startedAt,
    completedAt: workflow.completedAt,
    progress: stages.length === 0 ? 0 : Math.round((completed / stages.length) * 100),
    stages: stages.map((definition) => {
      const step = stepByKey.get(definition.key);
      return {
        key: definition.key,
        order: definition.order,
        name: definition.name,
        shortName: definition.shortName,
        description: definition.description,
        skill: definition.skill,
        artifacts: definition.artifacts,
        requiresHumanApproval: definition.requiresHumanApproval,
        minimumApproverRole: definition.minimumApproverRole,
        status: step?.status ?? "PENDING",
        approvedAt: step?.approvedAt ?? null,
        approvedById: step?.approvedById ?? null,
        comment: step?.comment ?? null,
        startedAt: step?.startedAt ?? null,
        completedAt: step?.completedAt ?? null,
      };
    }),
  };
}

export async function getWorkflowForProject(projectId: string) {
  return prisma.workflow.findFirst({
    where: { projectId },
    include: { steps: { orderBy: { order: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function ensureWorkflowForProject(
  projectId: string,
  scope: WorkflowScope = "fullstack",
) {
  const existing = await getWorkflowForProject(projectId);
  if (existing) return existing;

  const stages = getStagesForScope(scope);
  if (stages.length === 0) {
    throw Errors.validation("No stages are available for this workflow scope.");
  }

  return prisma.$transaction(async (tx) => {
    const workflow = await tx.workflow.create({
      data: {
        projectId,
        scope,
        status: "RUNNING",
        currentStageKey: stages[0]!.key,
        startedAt: new Date(),
        steps: {
          create: stages.map((stage, index) => ({
            stageKey: stage.key,
            order: stage.order,
            status: index === 0 ? "RUNNING" : "PENDING",
            startedAt: index === 0 ? new Date() : null,
          })),
        },
      },
    });

    await tx.activity.create({
      data: {
        projectId,
        type: "workflow.started",
        message: `SDLC workflow started (${scope})`,
        metadata: { workflowId: workflow.id, scope },
      },
    });

    return tx.workflow.findUniqueOrThrow({
      where: { id: workflow.id },
      include: { steps: { orderBy: { order: "asc" } } },
    });
  });
}

export async function submitStageDecision(input: {
  userId: string;
  workflowId: string;
  stageKey: string;
  decision: ApprovalDecision;
  comment?: string;
}) {
  const workflow = await prisma.workflow.findUnique({
    where: { id: input.workflowId },
    include: { project: true, steps: { orderBy: { order: "asc" } } },
  });

  if (!workflow) {
    throw Errors.notFound("Workflow not found.");
  }

  const membership = await requireOrganizationMembership(
    input.userId,
    workflow.project.organizationId,
  );

  const stageDefinition = SDLC_STAGES.find(
    (stage) => stage.key === input.stageKey,
  );
  if (!stageDefinition) {
    throw Errors.validation(`Unknown stage: ${input.stageKey}`);
  }
  if (!stageDefinition.requiredFor.includes(workflow.scope as WorkflowScope)) {
    throw Errors.validation(
      `Stage ${stageDefinition.name} is not part of a ${workflow.scope} workflow.`,
    );
  }

  const stepStates: WorkflowStepState[] = workflow.steps.map((step) => ({
    key: step.stageKey as StageKey,
    status: step.status,
  }));

  let result;
  try {
    result = applyStageDecision(
      stepStates,
      input.stageKey as StageKey,
      input.decision,
      membership.role,
      input.comment,
    );
  } catch (error) {
    throw Errors.validation(
      error instanceof Error ? error.message : "Unable to apply this decision.",
    );
  }

  if (input.decision === "APPROVED") {
    await assertStageReadyForApproval(
      workflow.projectId,
      input.stageKey as StageKey,
    );
  }

  const targetStep = workflow.steps.find(
    (step) => step.stageKey === input.stageKey,
  )!;
  const nextKey = result.nextStage?.key;
  const nextStep = nextKey
    ? workflow.steps.find((step) => step.stageKey === nextKey)
    : undefined;

  await prisma.$transaction(async (tx) => {
    if (input.decision === "APPROVED") {
      await tx.workflowStep.update({
        where: { id: targetStep.id },
        data: {
          status: "COMPLETED",
          approvedById: input.userId,
          approvedAt: new Date(),
          completedAt: new Date(),
          comment: input.comment ?? null,
        },
      });

      if (nextStep) {
        await tx.workflowStep.update({
          where: { id: nextStep.id },
          data: {
            status: "RUNNING",
            startedAt: nextStep.startedAt ?? new Date(),
          },
        });
      }
    } else {
      await tx.workflowStep.update({
        where: { id: targetStep.id },
        data: {
          status: "RUNNING",
          comment: input.comment ?? null,
        },
      });
    }

    if (
      input.decision === "CHANGES_REQUESTED" &&
      (input.stageKey === "REQUIREMENT_ANALYSIS" || input.stageKey === "PRD_REVIEW")
    ) {
      if (input.stageKey === "REQUIREMENT_ANALYSIS") {
        const reset = await tx.requirement.updateMany({
          where: {
            projectId: workflow.projectId,
            status: { not: "DRAFT" },
          },
          data: {
            status: "DRAFT",
            reviewComment: null,
            reviewedAt: null,
            reviewedById: null,
          },
        });

        if (reset.count > 0) {
          await tx.activity.create({
            data: {
              projectId: workflow.projectId,
              actorId: input.userId,
              type: "requirement.baseline.reset",
              message: `${reset.count} requirement decision${reset.count === 1 ? "" : "s"} reset to draft after changes were requested`,
              metadata: {
                workflowId: workflow.id,
                stageKey: input.stageKey,
                resetCount: reset.count,
              },
            },
          });
        }
      }

      await tx.document.deleteMany({
        where: {
          projectId: workflow.projectId,
          kind: "PRD_REVIEW",
        },
      });
    }

    await tx.approval.create({
      data: {
        workflowStepId: targetStep.id,
        userId: input.userId,
        decision: input.decision,
        comment: input.comment ?? null,
      },
    });

    const completedAt = new Date();
    await tx.workflow.update({
      where: { id: workflow.id },
      data: {
        status: result.workflowComplete ? "COMPLETED" : "RUNNING",
        currentStageKey: result.workflowComplete
          ? null
          : (nextKey ?? input.stageKey),
        ...(result.workflowComplete ? { completedAt } : {}),
      },
    });

    await tx.activity.create({
      data: {
        projectId: workflow.projectId,
        actorId: input.userId,
        type:
          input.decision === "APPROVED"
            ? "workflow.stage.approved"
            : "workflow.stage.changes_requested",
        message:
          input.decision === "APPROVED"
            ? `${stageDefinition.name} approved`
            : `Changes requested on ${stageDefinition.name}`,
        metadata: {
          workflowId: workflow.id,
          stageKey: input.stageKey,
          nextStageKey: nextKey ?? null,
        },
      },
    });
  });

  const updated = await getWorkflowForProject(workflow.projectId);
  return serializeWorkflow(updated!);
}
