import { prisma } from "@devflow/db";
import type { CreateProjectInput } from "@devflow/shared";
import { SDLC_STAGES, createInitialSteps } from "@devflow/workflow";
import { Errors } from "../../lib/errors.js";
import { uniqueSlug } from "../../lib/validation.js";

interface ProjectCardSource {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  createdAt: Date;
  _count: { requirements: number; tasks: number };
  workflows: Array<{
    id: string;
    scope: string;
    status: string;
    currentStageKey: string | null;
    _count: { steps: number };
  }>;
}

export function serializeProjectCard(project: ProjectCardSource) {
  const workflow = project.workflows[0];
  const currentStage = workflow?.currentStageKey
    ? SDLC_STAGES.find((stage) => stage.key === workflow.currentStageKey)
    : undefined;

  return {
    id: project.id,
    name: project.name,
    slug: project.slug,
    description: project.description,
    status: project.status,
    createdAt: project.createdAt,
    requirementCount: project._count.requirements,
    taskCount: project._count.tasks,
    workflow: workflow
      ? {
          id: workflow.id,
          scope: workflow.scope,
          status: workflow.status,
          currentStageKey: workflow.currentStageKey,
          currentStageName: currentStage?.name ?? null,
          totalStages: workflow._count.steps,
        }
      : null,
  };
}

export async function createProject(input: {
  organizationId: string;
  createdById: string;
  input: CreateProjectInput;
}) {
  const slug = input.input.slug ?? uniqueSlug(input.input.name);

  try {
    return await prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          organizationId: input.organizationId,
          name: input.input.name,
          slug,
          description: input.input.description ?? null,
          createdById: input.createdById,
        },
      });

      const steps = createInitialSteps("fullstack");
      const workflow = await tx.workflow.create({
        data: {
          projectId: project.id,
          scope: "fullstack",
          status: "RUNNING",
          currentStageKey: steps[0]!.key,
          startedAt: new Date(),
          steps: {
            create: steps.map((step) => {
              const definition = SDLC_STAGES.find((item) => item.key === step.key)!;
              return {
                stageKey: step.key,
                order: definition.order,
                status: step.status,
                startedAt: step.status === "RUNNING" ? new Date() : null,
              };
            }),
          },
        },
      });

      await tx.activity.create({
        data: {
          projectId: project.id,
          actorId: input.createdById,
          type: "project.created",
          message: `Project ${project.name} created`,
        },
      });

      await tx.activity.create({
        data: {
          projectId: project.id,
          actorId: input.createdById,
          type: "workflow.started",
          message: `SDLC workflow started for ${project.name}`,
          metadata: { workflowId: workflow.id, scope: workflow.scope },
        },
      });

      return {
        id: project.id,
        name: project.name,
        slug: project.slug,
        description: project.description,
        status: project.status,
        createdAt: project.createdAt,
        requirementCount: 0,
        taskCount: 0,
        workflow: {
          id: workflow.id,
          scope: workflow.scope,
          status: workflow.status,
          currentStageKey: workflow.currentStageKey,
          currentStageName: SDLC_STAGES[0]!.name,
          totalStages: steps.length,
        },
      };
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      throw Errors.conflict("A project with this slug already exists.");
    }
    throw error;
  }
}
