import { randomUUID } from "node:crypto";
import { prisma } from "@devflow/db";
import type {
  Document,
  DocumentKind,
  Prisma,
  Requirement,
} from "@devflow/db";
import type {
  DocumentUploadInput,
  RequirementDecisionInput,
  UpdateRequirementInput,
} from "@devflow/shared";
import {
  buildPrdReviewDocument,
  buildRequirementsDocument,
  buildTraceabilityDocument,
  extractRequirements,
  type ExtractionIssue,
  type ExtractionResult,
  type ExtractionSummary,
} from "@devflow/requirements";
import type { StageKey } from "@devflow/workflow";
import { Errors } from "../../lib/errors.js";

const GENERATED_KINDS: DocumentKind[] = [
  "REQUIREMENTS",
  "TRACEABILITY",
  "PRD_REVIEW",
];

interface ReadinessSource {
  requirements: Array<{ status: string }>;
  documents: Array<{ kind: string }>;
  steps: Array<{ stageKey: string; status: string }>;
}

export interface RequirementInsights {
  summary: ExtractionSummary;
  issues: ExtractionIssue[];
}

export interface RequirementReadiness {
  stage1Ready: boolean;
  stage2Ready: boolean;
  editable: boolean;
  counts: {
    total: number;
    approved: number;
    draft: number;
    rejected: number;
  };
  artifacts: {
    sourcePrd: boolean;
    requirementsDoc: boolean;
    traceabilityDoc: boolean;
    prdReviewDoc: boolean;
  };
  blockers: string[];
  stage2Blockers: string[];
  stages: {
    REQUIREMENT_ANALYSIS: string;
    PRD_REVIEW: string;
  };
  canExtract: boolean;
}

function criteriaOf(value: Prisma.JsonValue | null): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string");
}

function summarize(
  requirements: Requirement[],
  issueCount: number,
): ExtractionSummary {
  return {
    total: requirements.length,
    functional: requirements.filter((item) => item.type === "FUNCTIONAL").length,
    nonFunctional: requirements.filter((item) => item.type === "NON_FUNCTIONAL")
      .length,
    must: requirements.filter((item) => item.priority === "MUST").length,
    should: requirements.filter((item) => item.priority === "SHOULD").length,
    could: requirements.filter((item) => item.priority === "COULD").length,
    inferredCriteria: requirements.filter((item) => item.inferredCriteria).length,
    issueCount,
  };
}

/**
 * Rebuilds an extraction result from the current database baseline so generated
 * artifacts always reflect human edits and decisions, not just the first pass.
 */
function resultFromRequirements(
  markdown: string,
  requirements: Requirement[],
): ExtractionResult {
  const extraction = extractRequirements(markdown);
  return {
    sourceTitle: extraction.sourceTitle,
    issues: extraction.issues,
    summary: summarize(requirements, extraction.issues.length),
    requirements: requirements.map((requirement) => ({
      key: requirement.key,
      title: requirement.title,
      description: requirement.description,
      type: requirement.type,
      priority: requirement.priority === "WONT" ? "COULD" : requirement.priority,
      acceptanceCriteria: criteriaOf(requirement.acceptanceCriteria),
      sourceLine: requirement.sourceLine ?? 0,
      inferredCriteria: requirement.inferredCriteria,
    })),
  };
}

function insightsFromResult(result: ExtractionResult): RequirementInsights {
  return { summary: result.summary, issues: result.issues };
}

export function serializeDocument(document: Document, includeContent = false) {
  return {
    id: document.id,
    projectId: document.projectId,
    name: document.name,
    kind: document.kind,
    mimeType: document.mimeType,
    sizeBytes: document.sizeBytes,
    createdAt: document.createdAt,
    updatedAt: document.updatedAt,
    preview: document.content
      ? document.content.replace(/\s+/g, " ").trim().slice(0, 240)
      : null,
    ...(includeContent ? { content: document.content } : {}),
  };
}

export function serializeRequirement(requirement: Requirement) {
  return {
    id: requirement.id,
    projectId: requirement.projectId,
    sourceDocumentId: requirement.sourceDocumentId,
    key: requirement.key,
    title: requirement.title,
    description: requirement.description,
    type: requirement.type,
    priority: requirement.priority,
    status: requirement.status,
    acceptanceCriteria: criteriaOf(requirement.acceptanceCriteria),
    sourceLine: requirement.sourceLine,
    inferredCriteria: requirement.inferredCriteria,
    reviewComment: requirement.reviewComment,
    reviewedAt: requirement.reviewedAt,
    createdAt: requirement.createdAt,
    updatedAt: requirement.updatedAt,
  };
}

export function computeReadiness(source: ReadinessSource): RequirementReadiness {
  const counts = {
    total: source.requirements.length,
    approved: source.requirements.filter((item) => item.status === "APPROVED")
      .length,
    draft: source.requirements.filter((item) => item.status === "DRAFT").length,
    rejected: source.requirements.filter((item) => item.status === "REJECTED")
      .length,
  };
  const kinds = new Set(source.documents.map((item) => item.kind));
  const artifacts = {
    sourcePrd: kinds.has("PRD_SOURCE"),
    requirementsDoc: kinds.has("REQUIREMENTS"),
    traceabilityDoc: kinds.has("TRACEABILITY"),
    prdReviewDoc: kinds.has("PRD_REVIEW"),
  };

  const blockers: string[] = [];
  if (!artifacts.sourcePrd) {
    blockers.push("Upload at least one PRD source document.");
  }
  if (counts.total === 0) {
    blockers.push("Extract requirements from the PRD.");
  }
  if (counts.draft > 0) {
    blockers.push(
      `${counts.draft} requirement${counts.draft === 1 ? "" : "s"} still need a review decision.`,
    );
  }
  if (counts.total > 0 && counts.approved === 0) {
    blockers.push("Approve at least one requirement.");
  }
  if (!artifacts.requirementsDoc) {
    blockers.push("Generate product-requirements.md.");
  }
  if (!artifacts.traceabilityDoc) {
    blockers.push("Generate traceability.md.");
  }

  const stage2Blockers = [...blockers];
  if (!artifacts.prdReviewDoc) {
    stage2Blockers.push("Generate the PRD review artifact.");
  }

  const stage1 = source.steps.find(
    (step) => step.stageKey === "REQUIREMENT_ANALYSIS",
  );
  const stage2 = source.steps.find((step) => step.stageKey === "PRD_REVIEW");
  const editable =
    stage1?.status === "RUNNING" || stage1?.status === "WAITING_FOR_APPROVAL";

  return {
    stage1Ready: blockers.length === 0,
    stage2Ready: stage2Blockers.length === 0,
    editable,
    counts,
    artifacts,
    blockers,
    stage2Blockers,
    stages: {
      REQUIREMENT_ANALYSIS: stage1?.status ?? "PENDING",
      PRD_REVIEW: stage2?.status ?? "PENDING",
    },
    canExtract: editable,
  };
}

async function loadReadinessSource(projectId: string): Promise<ReadinessSource> {
  const [requirements, documents, workflow] = await Promise.all([
    prisma.requirement.findMany({
      where: { projectId },
      select: { status: true },
    }),
    prisma.document.findMany({
      where: { projectId },
      select: { kind: true },
    }),
    prisma.workflow.findFirst({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      include: { steps: { select: { stageKey: true, status: true } } },
    }),
  ]);

  return { requirements, documents, steps: workflow?.steps ?? [] };
}

export async function getRequirementReadiness(
  projectId: string,
): Promise<RequirementReadiness> {
  return computeReadiness(await loadReadinessSource(projectId));
}

/**
 * Requirement edits are only allowed while Requirement Analysis is active.
 * Once that gate is approved the baseline is frozen; a human must request
 * changes on the gate before requirements can move again.
 */
export async function assertRequirementsEditable(projectId: string) {
  const workflow = await prisma.workflow.findFirst({
    where: { projectId },
    orderBy: { createdAt: "desc" },
    include: {
      steps: { where: { stageKey: "REQUIREMENT_ANALYSIS" } },
    },
  });
  const step = workflow?.steps[0];

  if (!workflow || !step) {
    throw Errors.conflict("This project does not have a workflow yet.");
  }
  if (step.status === "COMPLETED") {
    throw Errors.conflict(
      "Requirement Analysis is approved, so the requirement baseline is locked for this workflow.",
    );
  }
  if (step.status !== "RUNNING" && step.status !== "WAITING_FOR_APPROVAL") {
    throw Errors.conflict(
      "Requirement Analysis is not active, so the requirement baseline is locked.",
    );
  }
}

/**
 * Gate enforcement: requirement stages cannot be approved from the workflow
 * board until the underlying artifacts and human review decisions exist.
 */
export async function assertStageReadyForApproval(
  projectId: string,
  stageKey: StageKey,
): Promise<void> {
  if (stageKey !== "REQUIREMENT_ANALYSIS" && stageKey !== "PRD_REVIEW") return;

  const readiness = await getRequirementReadiness(projectId);
  if (stageKey === "REQUIREMENT_ANALYSIS" && !readiness.stage1Ready) {
    throw Errors.validation(
      "Requirement Analysis cannot be approved yet. Resolve the readiness checklist first.",
      { blockers: readiness.blockers },
    );
  }
  if (stageKey === "PRD_REVIEW" && !readiness.stage2Ready) {
    throw Errors.validation(
      "PRD Review cannot be approved yet. Resolve the readiness checklist first.",
      { blockers: readiness.stage2Blockers },
    );
  }
}

export async function getRequirementsWorkspace(projectId: string) {
  const [documents, requirements, workflow] = await Promise.all([
    prisma.document.findMany({
      where: { projectId },
      orderBy: [{ kind: "asc" }, { createdAt: "desc" }],
    }),
    prisma.requirement.findMany({
      where: { projectId },
      orderBy: [{ type: "asc" }, { key: "asc" }],
    }),
    prisma.workflow.findFirst({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      include: { steps: { select: { stageKey: true, status: true } } },
    }),
  ]);

  const source = documents.find(
    (document) => document.kind === "PRD_SOURCE" && document.content,
  );
  const insights =
    source?.content && requirements.length > 0
      ? insightsFromResult(resultFromRequirements(source.content, requirements))
      : null;

  return {
    documents: documents.map((document) => serializeDocument(document)),
    requirements: requirements.map(serializeRequirement),
    readiness: computeReadiness({
      requirements,
      documents,
      steps: workflow?.steps ?? [],
    }),
    insights,
  };
}

async function upsertGeneratedDocument(
  tx: Prisma.TransactionClient,
  projectId: string,
  kind: DocumentKind,
  name: string,
  content: string,
) {
  const existing = await tx.document.findFirst({
    where: { projectId, kind },
    select: { id: true },
  });
  const data = {
    projectId,
    kind,
    name,
    mimeType: "text/markdown",
    storageKey: `generated/${projectId}/${name}`,
    sizeBytes: Buffer.byteLength(content, "utf8"),
    content,
  } as const;

  if (existing) {
    return tx.document.update({ where: { id: existing.id }, data });
  }
  return tx.document.create({ data });
}

async function refreshRequirementArtifacts(
  tx: Prisma.TransactionClient,
  projectId: string,
) {
  const [source, requirements] = await Promise.all([
    tx.document.findFirst({
      where: { projectId, kind: "PRD_SOURCE" },
      orderBy: { createdAt: "desc" },
    }),
    tx.requirement.findMany({
      where: { projectId },
      orderBy: [{ type: "asc" }, { key: "asc" }],
    }),
  ]);

  if (!source?.content || requirements.length === 0) return;

  const result = resultFromRequirements(source.content, requirements);
  await upsertGeneratedDocument(
    tx,
    projectId,
    "REQUIREMENTS",
    "product-requirements.md",
    buildRequirementsDocument(result, source.name),
  );
  await upsertGeneratedDocument(
    tx,
    projectId,
    "TRACEABILITY",
    "traceability.md",
    buildTraceabilityDocument(result),
  );
}

export async function uploadPrdDocument(input: {
  projectId: string;
  actorId: string;
  input: DocumentUploadInput;
}) {
  await assertRequirementsEditable(input.projectId);

  const ext = input.input.mimeType === "text/plain" ? "txt" : "md";
  const document = await prisma.document.create({
    data: {
      projectId: input.projectId,
      name: input.input.name,
      kind: "PRD_SOURCE",
      mimeType: input.input.mimeType,
      storageKey: `uploads/${input.projectId}/${randomUUID()}.${ext}`,
      sizeBytes: Buffer.byteLength(input.input.content, "utf8"),
      content: input.input.content,
    },
  });

  await prisma.activity.create({
    data: {
      projectId: input.projectId,
      actorId: input.actorId,
      type: "document.uploaded",
      message: `PRD uploaded: ${document.name}`,
      metadata: { documentId: document.id, sizeBytes: document.sizeBytes },
    },
  });

  return serializeDocument(document);
}

export async function extractProjectRequirements(input: {
  projectId: string;
  actorId: string;
  documentId: string;
}) {
  const [document, workflow] = await Promise.all([
    prisma.document.findFirst({
      where: { id: input.documentId, projectId: input.projectId },
    }),
    prisma.workflow.findFirst({
      where: { projectId: input.projectId },
      orderBy: { createdAt: "desc" },
      include: { steps: { where: { stageKey: "REQUIREMENT_ANALYSIS" } } },
    }),
  ]);

  if (!document || document.kind !== "PRD_SOURCE" || !document.content) {
    throw Errors.notFound("PRD document not found.");
  }

  const stage = workflow?.steps[0];
  if (!workflow || !stage) {
    throw Errors.conflict("This project does not have a workflow yet.");
  }
  if (stage.status === "COMPLETED") {
    throw Errors.conflict(
      "Requirement Analysis is approved, so the requirement baseline is locked for this workflow.",
    );
  }
  if (stage.status !== "RUNNING" && stage.status !== "WAITING_FOR_APPROVAL") {
    throw Errors.conflict(
      "Requirement Analysis is not active, so the requirement baseline is locked.",
    );
  }

  const result = extractRequirements(document.content);
  if (result.requirements.length === 0) {
    throw Errors.validation(
      "No requirement statements were found in this PRD. Add bullets or sentences with must, should or shall.",
      { issues: result.issues },
    );
  }

  const requirementsDoc = buildRequirementsDocument(result, document.name);
  const traceabilityDoc = buildTraceabilityDocument(result);

  await prisma.$transaction(async (tx) => {
    await tx.requirement.deleteMany({ where: { projectId: input.projectId } });
    await tx.document.deleteMany({
      where: {
        projectId: input.projectId,
        kind: { in: GENERATED_KINDS },
      },
    });

    await upsertGeneratedDocument(
      tx,
      input.projectId,
      "REQUIREMENTS",
      "product-requirements.md",
      requirementsDoc,
    );
    await upsertGeneratedDocument(
      tx,
      input.projectId,
      "TRACEABILITY",
      "traceability.md",
      traceabilityDoc,
    );

    await tx.requirement.createMany({
      data: result.requirements.map((requirement) => ({
        projectId: input.projectId,
        sourceDocumentId: document.id,
        key: requirement.key,
        title: requirement.title,
        description: requirement.description,
        type: requirement.type,
        priority: requirement.priority,
        status: "DRAFT",
        acceptanceCriteria:
          requirement.acceptanceCriteria as Prisma.InputJsonValue,
        sourceLine: requirement.sourceLine,
        inferredCriteria: requirement.inferredCriteria,
      })),
    });

    await tx.activity.create({
      data: {
        projectId: input.projectId,
        actorId: input.actorId,
        type: "requirements.extracted",
        message: `Extracted ${result.requirements.length} requirements from ${document.name}`,
        metadata: {
          documentId: document.id,
          summary: result.summary,
          issues: result.issues.slice(0, 10),
        } as unknown as Prisma.InputJsonValue,
      },
    });
  });

  return getRequirementsWorkspace(input.projectId);
}

export async function updateRequirement(input: {
  requirementId: string;
  actorId: string;
  input: UpdateRequirementInput;
}) {
  const requirement = await prisma.requirement.findUnique({
    where: { id: input.requirementId },
  });
  if (!requirement) {
    throw Errors.notFound("Requirement not found.");
  }

  await assertRequirementsEditable(requirement.projectId);

  await prisma.$transaction(async (tx) => {
    await tx.requirement.update({
      where: { id: requirement.id },
      data: {
        ...(input.input.title === undefined ? {} : { title: input.input.title }),
        ...(input.input.description === undefined
          ? {}
          : { description: input.input.description }),
        ...(input.input.priority === undefined
          ? {}
          : { priority: input.input.priority }),
        ...(input.input.acceptanceCriteria === undefined
          ? {}
          : {
              acceptanceCriteria:
                input.input.acceptanceCriteria as Prisma.InputJsonValue,
              inferredCriteria: false,
            }),
        status: "DRAFT",
        reviewComment: null,
        reviewedAt: null,
        reviewedById: null,
      },
    });

    await tx.document.deleteMany({
      where: { projectId: requirement.projectId, kind: "PRD_REVIEW" },
    });
    await refreshRequirementArtifacts(tx, requirement.projectId);

    await tx.activity.create({
      data: {
        projectId: requirement.projectId,
        actorId: input.actorId,
        type: "requirement.updated",
        message: `${requirement.key} edited and returned to draft`,
        metadata: { requirementId: requirement.id, key: requirement.key },
      },
    });
  });

  const updated = await prisma.requirement.findUniqueOrThrow({
    where: { id: requirement.id },
  });
  return {
    requirement: serializeRequirement(updated),
    readiness: await getRequirementReadiness(requirement.projectId),
  };
}

export async function decideRequirement(input: {
  requirementId: string;
  actorId: string;
  input: RequirementDecisionInput;
}) {
  const requirement = await prisma.requirement.findUnique({
    where: { id: input.requirementId },
  });
  if (!requirement) {
    throw Errors.notFound("Requirement not found.");
  }

  await assertRequirementsEditable(requirement.projectId);

  await prisma.$transaction(async (tx) => {
    await tx.requirement.update({
      where: { id: requirement.id },
      data: {
        status: input.input.decision,
        reviewComment: input.input.comment ?? null,
        reviewedById: input.actorId,
        reviewedAt: new Date(),
      },
    });

    await tx.document.deleteMany({
      where: { projectId: requirement.projectId, kind: "PRD_REVIEW" },
    });
    await refreshRequirementArtifacts(tx, requirement.projectId);

    await tx.activity.create({
      data: {
        projectId: requirement.projectId,
        actorId: input.actorId,
        type:
          input.input.decision === "APPROVED"
            ? "requirement.approved"
            : "requirement.rejected",
        message: `${requirement.key} ${requirement.title} ${
          input.input.decision === "APPROVED" ? "approved" : "rejected"
        }`,
        metadata: {
          requirementId: requirement.id,
          key: requirement.key,
          comment: input.input.comment ?? null,
        },
      },
    });
  });

  const updated = await prisma.requirement.findUniqueOrThrow({
    where: { id: requirement.id },
  });
  return {
    requirement: serializeRequirement(updated),
    readiness: await getRequirementReadiness(requirement.projectId),
  };
}

export async function generatePrdReview(input: {
  projectId: string;
  actorId: string;
  note?: string;
}) {
  const [source, requirements, readiness] = await Promise.all([
    prisma.document.findFirst({
      where: { projectId: input.projectId, kind: "PRD_SOURCE" },
      orderBy: { createdAt: "desc" },
    }),
    prisma.requirement.findMany({
      where: { projectId: input.projectId },
      orderBy: [{ type: "asc" }, { key: "asc" }],
    }),
    getRequirementReadiness(input.projectId),
  ]);

  if (!source?.content) {
    throw Errors.validation("Upload a PRD before generating the review artifact.");
  }
  if (requirements.length === 0) {
    throw Errors.validation(
      "Extract and review requirements before generating the review artifact.",
    );
  }
  if (readiness.stages.PRD_REVIEW === "COMPLETED") {
    throw Errors.conflict(
      "PRD Review is approved, so the review artifact is locked for this workflow.",
    );
  }
  if (!readiness.stage1Ready) {
    throw Errors.validation(
      "Finish the requirement review checklist before generating the PRD review artifact.",
      { blockers: readiness.blockers },
    );
  }

  const result = resultFromRequirements(source.content, requirements);
  const content = buildPrdReviewDocument(result, input.note);

  await prisma.$transaction(async (tx) => {
    await upsertGeneratedDocument(
      tx,
      input.projectId,
      "PRD_REVIEW",
      "prd-review.md",
      content,
    );
    await tx.activity.create({
      data: {
        projectId: input.projectId,
        actorId: input.actorId,
        type: "prd.review.generated",
        message: `PRD review artifact regenerated (${requirements.length} requirements)`,
        metadata: {
          approved: requirements.filter((item) => item.status === "APPROVED")
            .length,
          rejected: requirements.filter((item) => item.status === "REJECTED")
            .length,
        },
      },
    });
  });

  return getRequirementsWorkspace(input.projectId);
}

export async function getDocument(documentId: string) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    include: { project: { select: { organizationId: true } } },
  });
  if (!document) {
    throw Errors.notFound("Document not found.");
  }
  return document;
}
