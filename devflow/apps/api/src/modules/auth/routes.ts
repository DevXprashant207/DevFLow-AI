import type { FastifyPluginAsync } from "fastify";
import bcrypt from "bcryptjs";
import { prisma } from "@devflow/db";
import { loginSchema, registerSchema } from "@devflow/shared";
import {
  AUTH_COOKIE,
  clearAuthCookie,
  createAccessToken,
  setAuthCookie,
} from "../../lib/auth-token.js";
import { requireUser } from "../../lib/access.js";
import { Errors } from "../../lib/errors.js";
import { parseInput, uniqueSlug } from "../../lib/validation.js";

interface MemberWithOrganization {
  role: string;
  organization: { id: string; name: string; slug: string };
}

function serializeUser(user: {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: Date;
  memberships: MemberWithOrganization[];
}) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    organizations: user.memberships.map((membership) => ({
      id: membership.organization.id,
      name: membership.organization.name,
      slug: membership.organization.slug,
      role: membership.role,
    })),
  };
}

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post("/auth/register", async (request, reply) => {
    const input = parseInput(registerSchema, request.body);

    const existing = await prisma.user.findUnique({
      where: { email: input.email },
      select: { id: true },
    });
    if (existing) {
      throw Errors.conflict("An account with this email already exists.");
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const organizationName = `${input.name}'s Workspace`;

    let user;
    try {
      user = await prisma.user.create({
        data: {
          name: input.name,
          email: input.email,
          passwordHash,
          memberships: {
            create: {
              role: "OWNER",
              organization: {
                create: {
                  name: organizationName,
                  slug: uniqueSlug(input.name),
                },
              },
            },
          },
        },
        include: {
          memberships: { include: { organization: true } },
        },
      });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "P2002"
      ) {
        throw Errors.conflict("An account with this email already exists.");
      }
      throw error;
    }

    const token = await createAccessToken({
      sub: user.id,
      email: user.email,
      name: user.name,
    });
    setAuthCookie(reply, token);

    return {
      data: {
        user: serializeUser(user),
        token,
      },
    };
  });

  app.post("/auth/login", async (request, reply) => {
    const input = parseInput(loginSchema, request.body);

    const user = await prisma.user.findUnique({
      where: { email: input.email },
      include: { memberships: { include: { organization: true } } },
    });

    if (!user || !(await bcrypt.compare(input.password, user.passwordHash))) {
      throw Errors.unauthorized("Email or password is incorrect.");
    }

    const token = await createAccessToken({
      sub: user.id,
      email: user.email,
      name: user.name,
    });
    setAuthCookie(reply, token);

    return {
      data: {
        user: serializeUser(user),
        token,
      },
    };
  });

  app.post("/auth/logout", async (_request, reply) => {
    clearAuthCookie(reply);
    return { data: { success: true } };
  });

  app.get("/auth/me", { preHandler: app.authenticate }, async (request) => {
    const current = requireUser(request);
    const user = await prisma.user.findUnique({
      where: { id: current.id },
      include: { memberships: { include: { organization: true } } },
    });

    if (!user) {
      throw Errors.unauthorized("Your session is no longer valid.");
    }

    return { data: { user: serializeUser(user) } };
  });

  app.get("/auth/session", async (request) => {
    const token = request.cookies[AUTH_COOKIE];
    return { data: { authenticated: Boolean(token) } };
  });
};
