import type { FastifyInstance } from "fastify";
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import { env } from "./env.js";
import { AUTH_COOKIE, verifyAccessToken } from "./lib/auth-token.js";
import { AppError, Errors } from "./lib/errors.js";
import { authRoutes } from "./modules/auth/routes.js";
import { organizationRoutes } from "./modules/organizations/routes.js";
import { projectRoutes } from "./modules/projects/routes.js";
import { requirementRoutes } from "./modules/requirements/routes.js";
import { workflowRoutes } from "./modules/workflows/routes.js";
import { dashboardRoutes } from "./modules/dashboard/routes.js";

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger:
      env.NODE_ENV === "test"
        ? false
        : {
            level: env.NODE_ENV === "development" ? "info" : "warn",
          },
    trustProxy: true,
  });

  await app.register(helmet, { contentSecurityPolicy: false });
  await app.register(cors, {
    origin: env.WEB_ORIGIN,
    credentials: true,
  });
  await app.register(cookie);

  app.decorateRequest("user", null);
  app.decorate("authenticate", async (request) => {
    const bearer = request.headers.authorization?.startsWith("Bearer ")
      ? request.headers.authorization.slice(7)
      : undefined;
    const token = request.cookies[AUTH_COOKIE] ?? bearer;

    if (!token) {
      throw Errors.unauthorized();
    }

    try {
      const claims = await verifyAccessToken(token);
      request.user = {
        id: claims.sub,
        email: claims.email,
        name: claims.name,
      };
    } catch {
      throw Errors.unauthorized("Your session has expired. Please sign in again.");
    }
  });

  app.setErrorHandler((error, request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.details === undefined ? {} : { details: error.details }),
        },
      });
    }

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return reply.status(409).send({
        error: {
          code: "CONFLICT",
          message: "A record with those unique values already exists.",
        },
      });
    }

    request.log.error({ err: error }, "Unhandled request error");
    return reply.status(500).send({
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong on our side. Please try again.",
      },
    });
  });

  app.setNotFoundHandler((request, reply) => {
    return reply.status(404).send({
      error: {
        code: "NOT_FOUND",
        message: `Route ${request.method} ${request.url} does not exist.`,
      },
    });
  });

  app.get("/health", async () => ({ data: { status: "ok" } }));

  await app.register(
    async (v1) => {
      v1.get("/health", async () => ({
        data: { status: "ok", service: "devflow-api", version: "0.1.0" },
      }));
      await v1.register(authRoutes);
      await v1.register(organizationRoutes);
      await v1.register(projectRoutes);
      await v1.register(requirementRoutes);
      await v1.register(workflowRoutes);
      await v1.register(dashboardRoutes);
    },
    { prefix: "/v1" },
  );

  return app;
}
