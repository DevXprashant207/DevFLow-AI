import { describe, expect, it } from "vitest";
import { computeReadiness } from "./service.js";

const runningSteps = [
  { stageKey: "REQUIREMENT_ANALYSIS", status: "RUNNING" },
  { stageKey: "PRD_REVIEW", status: "PENDING" },
];

const generatedDocuments = [
  { kind: "PRD_SOURCE" },
  { kind: "REQUIREMENTS" },
  { kind: "TRACEABILITY" },
];

describe("computeReadiness", () => {
  it("blocks Requirement Analysis until a PRD and requirements exist", () => {
    const readiness = computeReadiness({
      requirements: [],
      documents: [],
      steps: runningSteps,
    });

    expect(readiness.stage1Ready).toBe(false);
    expect(readiness.stage2Ready).toBe(false);
    expect(readiness.editable).toBe(true);
    expect(readiness.canExtract).toBe(true);
    expect(readiness.blockers).toContain(
      "Upload at least one PRD source document.",
    );
    expect(readiness.blockers).toContain("Extract requirements from the PRD.");
  });

  it("requires every requirement to have a human decision", () => {
    const readiness = computeReadiness({
      requirements: [
        { status: "APPROVED" },
        { status: "DRAFT" },
        { status: "REJECTED" },
      ],
      documents: generatedDocuments,
      steps: runningSteps,
    });

    expect(readiness.stage1Ready).toBe(false);
    expect(readiness.counts).toEqual({
      total: 3,
      approved: 1,
      draft: 1,
      rejected: 1,
    });
    expect(readiness.blockers).toContain(
      "1 requirement still need a review decision.",
    );
  });

  it("opens Requirement Analysis but still requires the PRD review artifact", () => {
    const readiness = computeReadiness({
      requirements: [{ status: "APPROVED" }, { status: "REJECTED" }],
      documents: generatedDocuments,
      steps: runningSteps,
    });

    expect(readiness.stage1Ready).toBe(true);
    expect(readiness.stage2Ready).toBe(false);
    expect(readiness.stage2Blockers).toContain(
      "Generate the PRD review artifact.",
    );
  });

  it("opens PRD Review when every artifact and decision exists", () => {
    const readiness = computeReadiness({
      requirements: [{ status: "APPROVED" }],
      documents: [...generatedDocuments, { kind: "PRD_REVIEW" }],
      steps: runningSteps,
    });

    expect(readiness.stage1Ready).toBe(true);
    expect(readiness.stage2Ready).toBe(true);
    expect(readiness.blockers).toEqual([]);
    expect(readiness.stage2Blockers).toEqual([]);
  });

  it("freezes the baseline once Requirement Analysis is approved", () => {
    const readiness = computeReadiness({
      requirements: [{ status: "APPROVED" }],
      documents: [...generatedDocuments, { kind: "PRD_REVIEW" }],
      steps: [
        { stageKey: "REQUIREMENT_ANALYSIS", status: "COMPLETED" },
        { stageKey: "PRD_REVIEW", status: "RUNNING" },
      ],
    });

    expect(readiness.editable).toBe(false);
    expect(readiness.canExtract).toBe(false);
  });
});
