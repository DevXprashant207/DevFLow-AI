import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@devflow/db";
import { createOrganizationSchema, createProjectSchema } from "@devflow/shared";
import { requireUser } from "../../lib/access.js";
import { parseInput, uniqueSlug } from "../../lib/validation.js";
import { Errors } from "../../lib/errors.js";
import { createProject, serializeProjectCard } from "../projects/service.js";

export const organizationRoutes: FastifyPluginAsync = async (app) => {
  app.get("/organizations", { preHandler: app.authenticate }, async (request) => {
    const user = requireUser(request);
    const memberships = await prisma.organizationMember.findMany({
      where: { userId: user.id },
      include: {
        organization: {
          include: {
            _count: { select: { members: true, projects: true } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    return {
      data: memberships.map((membership) => ({
        id: membership.organization.id,
        name: membership.organization.name,
        slug: membership.organization.slug,
        role: membership.role,
        memberCount: membership.organization._count.members,
        projectCount: membership.organization._count.projects,
        createdAt: membership.organization.createdAt,
      })),
    };
  });

  app.post("/organizations", { preHandler: app.authenticate }, async (request) => {
    const user = requireUser(request);
    const input = parseInput(createOrganizationSchema, request.body);

    const organization = await prisma.organization.create({
      data: {
        name: input.name,
        slug: input.slug ?? uniqueSlug(input.name),
        members: {
          create: { userId: user.id, role: "OWNER" },
        },
      },
    });

    return {
      data: {
        id: organization.id,
        name: organization.name,
        slug: organization.slug,
        role: "OWNER",
        memberCount: 1,
        projectCount: 0,
        createdAt: organization.createdAt,
      },
    };
  });

  app.get(
    "/organizations/:organizationId",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { organizationId } = request.params as { organizationId: string };

      const membership = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: { organizationId, userId: user.id },
        },
        include: {
          organization: {
            include: {
              members: {
                include: { user: { select: { id: true, name: true, email: true } } },
                orderBy: { createdAt: "asc" },
              },
              _count: { select: { projects: true } },
            },
          },
        },
      });

      if (!membership) {
        throw Errors.notFound("Organization not found.");
      }

      const { organization } = membership;
      return {
        data: {
          id: organization.id,
          name: organization.name,
          slug: organization.slug,
          role: membership.role,
          projectCount: organization._count.projects,
          members: organization.members.map((member) => ({
            id: member.user.id,
            name: member.user.name,
            email: member.user.email,
            role: member.role,
            joinedAt: member.createdAt,
          })),
          createdAt: organization.createdAt,
        },
      };
    },
  );

  app.get(
    "/organizations/:organizationId/projects",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { organizationId } = request.params as { organizationId: string };

      const membership = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: { organizationId, userId: user.id },
        },
        select: { role: true },
      });
      if (!membership) {
        throw Errors.notFound("Organization not found.");
      }

      const projects = await prisma.project.findMany({
        where: { organizationId },
        include: {
          _count: { select: { requirements: true, tasks: true } },
          workflows: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { _count: { select: { steps: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      });

      return {
        data: projects.map((project) => serializeProjectCard(project)),
      };
    },
  );

  app.post(
    "/organizations/:organizationId/projects",
    { preHandler: app.authenticate },
    async (request) => {
      const user = requireUser(request);
      const { organizationId } = request.params as { organizationId: string };
      const input = parseInput(createProjectSchema, request.body);

      const membership = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: { organizationId, userId: user.id },
        },
        select: { role: true },
      });
      if (!membership) {
        throw Errors.notFound("Organization not found.");
      }
      if (!["OWNER", "ADMIN", "ENGINEERING_LEAD"].includes(membership.role)) {
        throw Errors.forbidden(
          "Only owners, admins and engineering leads can create projects.",
        );
      }

      const project = await createProject({
        organizationId,
        createdById: user.id,
        input,
      });

      return { data: project };
    },
  );
};
