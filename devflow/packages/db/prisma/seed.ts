import { PrismaClient } from "@prisma/client";
import { createInitialSteps, SDLC_STAGES } from "@devflow/workflow";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEMO_PRD = `# Customer Portal — Billing PRD

## Functional Requirements
- FR-1: Customers must sign in with email and password.
  - Given valid credentials, when the customer submits the login form, then a session is created.
  - Given invalid credentials, when the customer submits the login form, then an inline error is shown.
- FR-2: Customers should view invoices in a table.
  - Given invoices exist, when the customer opens billing, then invoices are listed newest first.
- FR-3: Admins must be able to issue a refund.
- FR-4: The portal could remember the selected billing period.

## Non-Functional Requirements
- NFR-1: The portal must respond in under 500ms at p95.
- NFR-2: All payment data must be encrypted at rest.
- NFR-3: Authentication endpoints must be protected by rate limiting.

## Edge cases
Invalid or missing input returns a clear error without leaving partial state.
`;

async function main() {
  const passwordHash = await bcrypt.hash("Demo1234!", 12);

  const user = await prisma.user.upsert({
    where: { email: "demo@devflow.ai" },
    update: { passwordHash },
    create: {
      email: "demo@devflow.ai",
      name: "Demo Founder",
      passwordHash,
    },
  });

  const organization = await prisma.organization.upsert({
    where: { slug: "acme-labs" },
    update: {},
    create: {
      name: "Acme Labs",
      slug: "acme-labs",
      members: {
        create: { userId: user.id, role: "OWNER" },
      },
    },
  });

  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: {
        organizationId: organization.id,
        userId: user.id,
      },
    },
    update: { role: "OWNER" },
    create: {
      organizationId: organization.id,
      userId: user.id,
      role: "OWNER",
    },
  });

  const project = await prisma.project.upsert({
    where: {
      organizationId_slug: {
        organizationId: organization.id,
        slug: "customer-portal",
      },
    },
    update: {},
    create: {
      organizationId: organization.id,
      name: "Customer Portal",
      slug: "customer-portal",
      description:
        "Self-serve customer portal for billing, account settings and support.",
      createdById: user.id,
    },
  });

  const existingWorkflow = await prisma.workflow.findFirst({
    where: { projectId: project.id },
  });

  if (!existingWorkflow) {
    const steps = createInitialSteps("fullstack");
    const workflow = await prisma.workflow.create({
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

    await prisma.activity.create({
      data: {
        projectId: project.id,
        actorId: user.id,
        type: "workflow.started",
        message: `SDLC workflow started for ${project.name}`,
        metadata: { workflowId: workflow.id, scope: "fullstack" },
      },
    });
  }

  const demoPrdName = "Customer Portal Billing PRD";
  const existingDemoPrd = await prisma.document.findFirst({
    where: {
      projectId: project.id,
      kind: "PRD_SOURCE",
      name: demoPrdName,
    },
  });

  if (!existingDemoPrd) {
    await prisma.document.create({
      data: {
        projectId: project.id,
        name: demoPrdName,
        kind: "PRD_SOURCE",
        mimeType: "text/markdown",
        storageKey: `seed/${project.id}/customer-portal-billing-prd.md`,
        sizeBytes: Buffer.byteLength(DEMO_PRD, "utf8"),
        content: DEMO_PRD,
      },
    });

    await prisma.activity.create({
      data: {
        projectId: project.id,
        actorId: user.id,
        type: "document.uploaded",
        message: `Demo PRD seeded: ${demoPrdName}`,
      },
    });
  }

  await prisma.activity.create({
    data: {
      projectId: project.id,
      actorId: user.id,
      type: "project.created",
      message: `Project ${project.name} is ready`,
    },
  });

  console.log("Seed complete.");
  console.log("Login with demo@devflow.ai / Demo1234!");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
