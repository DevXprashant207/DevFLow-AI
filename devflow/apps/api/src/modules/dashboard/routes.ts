import type { FastifyPluginAsync } from "fastify";
import { prisma } from "@devflow/db";
import { requireUser } from "../../lib/access.js";

export const dashboardRoutes: FastifyPluginAsync = async (app) => {
  app.get("/dashboard", { preHandler: app.authenticate }, async (request) => {
    const user = requireUser(request);

    const memberships = await prisma.organizationMember.findMany({
      where: { userId: user.id },
      select: { organizationId: true, organization: { select: { name: true } } },
    });
    const organizationIds = memberships.map((item) => item.organizationId);

    const projectScope = { organizationId: { in: organizationIds } };

    const [
      activeProjects,
      totalProjects,
      pendingApprovals,
      runningAgentRuns,
      completedTasks,
      failedExecutions,
      openPullRequests,
      recentActivity,
      projects,
    ] = await Promise.all([
      prisma.project.count({ where: { ...projectScope, status: "ACTIVE" } }),
      prisma.project.count({ where: projectScope }),
      prisma.workflowStep.count({
        where: {
          status: "WAITING_FOR_APPROVAL",
          workflow: { project: projectScope },
        },
      }),
      prisma.agentRun.count({
        where: { status: "RUNNING", workflow: { project: projectScope } },
      }),
      prisma.task.count({ where: { project: projectScope, status: "COMPLETED" } }),
      prisma.agentRun.count({
        where: { status: "FAILED", workflow: { project: projectScope } },
      }),
      prisma.pullRequest.count({
        where: { project: projectScope, status: "OPEN" },
      }),
      prisma.activity.findMany({
        where: { project: projectScope },
        include: {
          actor: { select: { id: true, name: true } },
          project: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 8,
      }),
      prisma.project.findMany({
        where: projectScope,
        include: {
          _count: { select: { requirements: true, tasks: true } },
          workflows: {
            orderBy: { createdAt: "desc" },
            take: 1,
            include: { _count: { select: { steps: true } } },
          },
        },
        orderBy: { updatedAt: "desc" },
        take: 4,
      }),
    ]);

    return {
      data: {
        metrics: {
          activeProjects,
          totalProjects,
          pendingApprovals,
          runningAgentRuns,
          completedTasks,
          failedExecutions,
          openPullRequests,
        },
        organizations: memberships.map((item) => ({
          id: item.organizationId,
          name: item.organization.name,
        })),
        recentActivity: recentActivity.map((item) => ({
          id: item.id,
          type: item.type,
          message: item.message,
          createdAt: item.createdAt,
          actor: item.actor,
          project: item.project,
        })),
        projects: projects.map((project) => ({
          id: project.id,
          name: project.name,
          slug: project.slug,
          description: project.description,
          status: project.status,
          requirementCount: project._count.requirements,
          taskCount: project._count.tasks,
          workflow: project.workflows[0]
            ? {
                id: project.workflows[0].id,
                scope: project.workflows[0].scope,
                status: project.workflows[0].status,
                currentStageKey: project.workflows[0].currentStageKey,
                totalStages: project.workflows[0]._count.steps,
              }
            : null,
        })),
      },
    };
  });
};
