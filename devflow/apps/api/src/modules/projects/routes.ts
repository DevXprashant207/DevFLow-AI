import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@devflow/db";
import { updateProjectSchema } from "@devflow/shared";
import {
  requireOrganizationMembership,
  requireProjectAccess,
  requireUser,
} from "../../lib/access.js";
import { Errors } from "../../lib/errors.js";
import { parseInput } from "../../lib/validation.js";
import { serializeWorkflow } from "../workflows/service.js";
import { getRequirementReadiness } from "../requirements/service.js";

export const projectRoutes: FastifyPluginAsync = async (app) => {
  app.get(
    "/projects/:projectId",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { projectId } = request.params as { projectId: string };
      await requireProjectAccess(user.id, projectId);

      const project = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          organization: true,
          createdBy: { select: { id: true, name: true, email: true } },
          repository: true,
          _count: {
            select: {
              requirements: true,
              epics: true,
              tasks: true,
              pullRequests: true,
              documents: true,
            },
          },
          workflows: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { steps: { orderBy: { order: "asc" } } },
          },
        },
      });

      if (!project) {
        throw Errors.notFound("Project not found.");
      }

      const workflow = project.workflows[0];
      const requirementsReadiness = await getRequirementReadiness(project.id);

      return {
        data: {
          id: project.id,
          name: project.name,
          slug: project.slug,
          description: project.description,
          status: project.status,
          createdAt: project.createdAt,
          updatedAt: project.updatedAt,
          organization: {
            id: project.organization.id,
            name: project.organization.name,
            slug: project.organization.slug,
          },
          createdBy: project.createdBy,
          repository: project.repository,
          counts: {
            requirements: project._count.requirements,
            epics: project._count.epics,
            tasks: project._count.tasks,
            pullRequests: project._count.pullRequests,
            documents: project._count.documents,
          },
          workflow: workflow ? serializeWorkflow(workflow) : null,
          requirementsReadiness,
        },
      };
    },
  );

  app.patch(
    "/projects/:projectId",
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
          "Only owners, admins and engineering leads can update a project.",
        );
      }

      const input = parseInput(updateProjectSchema, request.body);
      const updated = await prisma.project.update({
        where: { id: project.id },
        data: {
          ...(input.name === undefined ? {} : { name: input.name }),
          ...(input.description === undefined
            ? {}
            : { description: input.description }),
          ...(input.status === undefined ? {} : { status: input.status }),
        },
      });

      await prisma.activity.create({
        data: {
          projectId: project.id,
          actorId: user.id,
          type: "project.updated",
          message: `Project ${updated.name} updated`,
        },
      });

      return {
        data: {
          id: updated.id,
          name: updated.name,
          slug: updated.slug,
          description: updated.description,
          status: updated.status,
          updatedAt: updated.updatedAt,
        },
      };
    },
  );

  app.get(
    "/organizations/:organizationId/activity",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { organizationId } = request.params as { organizationId: string };
      await requireOrganizationMembership(user.id, organizationId);

      const activity = await prisma.activity.findMany({
        where: { project: { organizationId } },
        include: {
          actor: { select: { id: true, name: true } },
          project: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 25,
      });

      return {
        data: activity.map((item) => ({
          id: item.id,
          type: item.type,
          message: item.message,
          createdAt: item.createdAt,
          actor: item.actor,
          project: item.project,
        })),
      };
    },
  );
};
