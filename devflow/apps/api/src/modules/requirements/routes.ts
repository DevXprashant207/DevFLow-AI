import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@devflow/db";
import {
  canApproveRequirements,
  documentUploadSchema,
  extractionSchema,
  hasAtLeastRole,
  prdReviewSchema,
  requirementDecisionSchema,
  updateRequirementSchema,
  type OrgRole,
} from "@devflow/shared";
import { requireProjectAccess, requireUser } from "../../lib/access.js";
import { Errors } from "../../lib/errors.js";
import { parseInput } from "../../lib/validation.js";
import {
  decideRequirement,
  extractProjectRequirements,
  generatePrdReview,
  getDocument,
  getRequirementsWorkspace,
  serializeDocument,
  updateRequirement,
  uploadPrdDocument,
} from "./service.js";

function assertCanContribute(role: string) {
  if (!hasAtLeastRole(role as OrgRole, "DEVELOPER")) {
    throw Errors.forbidden(
      "You need the Developer role or higher to change requirements.",
    );
  }
}

async function projectIdForRequirement(requirementId: string) {
  const requirement = await prisma.requirement.findUnique({
    where: { id: requirementId },
    select: { projectId: true },
  });
  if (!requirement) {
    throw Errors.notFound("Requirement not found.");
  }
  return requirement.projectId;
}

export const requirementRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/projects/:projectId/requirements",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { projectId } = request.params as { projectId: string };
      await requireProjectAccess(user.id, projectId);

      return { data: await getRequirementsWorkspace(projectId) };
    },
  );

  app.get(
    "/documents/:documentId",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { documentId } = request.params as { documentId: string };
      const document = await getDocument(documentId);
      await requireProjectAccess(user.id, document.projectId);

      return { data: serializeDocument(document, true) };
    },
  );

  app.post(
    "/projects/:projectId/documents",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { projectId } = request.params as { projectId: string };
      const { membership } = await requireProjectAccess(user.id, projectId);
      assertCanContribute(membership.role);

      const input = parseInput(documentUploadSchema, request.body);
      const document = await uploadPrdDocument({
        projectId,
        actorId: user.id,
        input,
      });

      return { data: document };
    },
  );

  app.post(
    "/projects/:projectId/requirements/extract",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { projectId } = request.params as { projectId: string };
      const { membership } = await requireProjectAccess(user.id, projectId);
      assertCanContribute(membership.role);

      const input = parseInput(extractionSchema, request.body);
      const workspace = await extractProjectRequirements({
        projectId,
        actorId: user.id,
        documentId: input.documentId,
      });

      return { data: workspace };
    },
  );

  app.post(
    "/projects/:projectId/requirements/review",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { projectId } = request.params as { projectId: string };
      const { membership } = await requireProjectAccess(user.id, projectId);
      if (!canApproveRequirements(membership.role)) {
        throw Errors.forbidden(
          "Only engineering leads, admins and owners can sign off the PRD review.",
        );
      }

      const input = parseInput(prdReviewSchema, request.body);
      const workspace = await generatePrdReview({
        projectId,
        actorId: user.id,
        ...(input.note === undefined ? {} : { note: input.note }),
      });

      return { data: workspace };
    },
  );

  app.patch(
    "/requirements/:requirementId",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { requirementId } = request.params as { requirementId: string };
      const projectId = await projectIdForRequirement(requirementId);
      const { membership } = await requireProjectAccess(user.id, projectId);
      assertCanContribute(membership.role);

      const input = parseInput(updateRequirementSchema, request.body);
      const result = await updateRequirement({
        requirementId,
        actorId: user.id,
        input,
      });

      return { data: result };
    },
  );

  app.post(
    "/requirements/:requirementId/decision",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { requirementId } = request.params as { requirementId: string };
      const projectId = await projectIdForRequirement(requirementId);
      const { membership } = await requireProjectAccess(user.id, projectId);
      if (!canApproveRequirements(membership.role)) {
        throw Errors.forbidden(
          "Only engineering leads, admins and owners can approve requirements.",
        );
      }

      const input = parseInput(requirementDecisionSchema, request.body);
      const result = await decideRequirement({
        requirementId,
        actorId: user.id,
        input,
      });

      return { data: result };
    },
  );
};
