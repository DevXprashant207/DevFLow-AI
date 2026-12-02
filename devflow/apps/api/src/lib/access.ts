import type { FastifyReply, FastifyRequest } from "fastify";
import type { OrgRole } from "@devflow/shared";
import { hasAtLeastRole } from "@devflow/shared";
import { prisma } from "@devflow/db";
import { Errors } from "./errors.js";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
}

declare module "fastify" {
  interface FastifyRequest {
    user: AuthenticatedUser | null;
  }
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export function requireUser(request: FastifyRequest): AuthenticatedUser {
  if (!request.user) {
    throw Errors.unauthorized();
  }
  return request.user;
}

export async function requireOrganizationMembership(
  userId: string,
  organizationId: string,
  minimumRole?: OrgRole,
) {
  const membership = await prisma.organizationMember.findUnique({
    where: { organizationId_userId: { organizationId, userId } },
    include: { organization: true },
  });

  if (!membership) {
    throw Errors.notFound("Organization not found.");
  }

  if (minimumRole && !hasAtLeastRole(membership.role, minimumRole)) {
    throw Errors.forbidden(
      `This action requires the ${minimumRole} role or higher.`,
    );
  }

  return membership;
}

export async function requireProjectAccess(userId: string, projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { organization: true },
  });

  if (!project) {
    throw Errors.notFound("Project not found.");
  }

  const membership = await requireOrganizationMembership(
    userId,
    project.organizationId,
  );

  return { project, membership };
}
