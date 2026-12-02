import type { FastifyPluginAsync } from "fastify";
import { approvalDecisionSchema } from "@devflow/shared";
import { requireProjectAccess, requireUser } from "../../lib/access.js";
import { parseInput } from "../../lib/validation.js";
import { Errors } from "../../lib/errors.js";
import {
  ensureWorkflowForProject,
  getWorkflowForProject,
  serializeWorkflow,
  submitStageDecision,
} from "./service.js";

export const workflowRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/projects/:projectId/workflow",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { projectId } = request.params as { projectId: string };
      await requireProjectAccess(user.id, projectId);

      const workflow = await getWorkflowForProject(projectId);
      if (!workflow) {
        throw Errors.notFound("This project does not have a workflow yet.");
      }

      return { data: serializeWorkflow(workflow) };
    },
  );

  app.post(
    "/projects/:projectId/workflow",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { projectId } = request.params as { projectId: string };
      const { project, membership } = await requireProjectAccess(
        user.id,
        projectId,
      );

      if (!["OWNER", "ADMIN", "ENGINEERING_LEAD"].includes(membership.role)) {
        throw Errors.forbidden(
          "Only owners, admins and engineering leads can start a workflow.",
        );
      }

      const workflow = await ensureWorkflowForProject(project.id);
      return { data: serializeWorkflow(workflow) };
    },
  );

  app.post(
    "/workflows/:workflowId/stages/:stageKey/decision",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { workflowId, stageKey } = request.params as {
        workflowId: string;
        stageKey: string;
      };
      const input = parseInput(approvalDecisionSchema, request.body);

      const workflow = await submitStageDecision({
        userId: user.id,
        workflowId,
        stageKey,
        decision: input.decision,
        ...(input.comment === undefined ? {} : { comment: input.comment }),
      });

      return { data: workflow };
    },
  );
};
