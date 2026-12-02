import { describe, expect, it } from "vitest";
import { extractRequirements } from "./extract";
import {
  buildPrdReviewDocument,
  buildRequirementsDocument,
  buildTraceabilityDocument,
} from "./documents";

const samplePrd = `# Customer Portal PRD

## Functional Requirements
- Users must sign in with email and password.
  - Given valid credentials, when the user submits the form, then a session is created.
  - Given invalid credentials, when the user submits the form, then an inline error is shown.
- Customers should view their invoices in a table.
- Admins must be able to refund a payment.
- The system could remember the selected billing period.

## Non-Functional Requirements
- The portal must respond in under 500ms at p95.
- All payment data must be encrypted at rest.
`;

describe("extractRequirements", () => {
  it("extracts functional and non-functional requirements with keys and priorities", () => {
    const result = extractRequirements(samplePrd);

    expect(result.sourceTitle).toBe("Customer Portal PRD");
    expect(result.summary.total).toBe(6);
    expect(result.summary.functional).toBe(4);
    expect(result.summary.nonFunctional).toBe(2);
    expect(result.requirements.map((item) => item.key)).toEqual([
      "FR-001",
      "FR-002",
      "FR-003",
      "FR-004",
      "NFR-001",
      "NFR-002",
    ]);
    expect(result.requirements[1]?.priority).toBe("SHOULD");
    expect(result.requirements[3]?.priority).toBe("COULD");
    expect(result.requirements[4]?.type).toBe("NON_FUNCTIONAL");
  });

  it("attaches explicit acceptance criteria and marks inferred ones", () => {
    const result = extractRequirements(samplePrd);

    expect(result.requirements[0]?.acceptanceCriteria).toHaveLength(2);
    expect(result.requirements[0]?.inferredCriteria).toBe(false);
    expect(result.requirements[0]?.acceptanceCriteria[0]).toContain(
      "Given valid credentials",
    );
    expect(result.requirements[1]?.inferredCriteria).toBe(true);
    expect(result.summary.inferredCriteria).toBe(5);
  });

  it("surfaces vague language and unresolved decisions instead of guessing", () => {
    const result = extractRequirements(`
# Notes
## Requirements
- The dashboard must be fast and easy to use.
- Support must handle several edge cases (TBD).
`);

    const codes = result.issues.map((issue) => issue.code);
    expect(codes).toContain("VAGUE_SPEED");
    expect(codes).toContain("VAGUE_USABILITY");
    expect(codes).toContain("VAGUE_OPEN_ENDED_SCOPE");
    expect(codes).toContain("VAGUE_UNRESOLVED_DECISION");
  });

  it("reports an empty extraction instead of inventing requirements", () => {
    const result = extractRequirements("# Random notes\n\nJust a paragraph of context.");

    expect(result.requirements).toEqual([]);
    expect(result.issues.map((issue) => issue.code)).toContain("NO_REQUIREMENTS");
  });

  it("builds reviewable requirement, traceability and PRD review documents", () => {
    const result = extractRequirements(samplePrd);
    const requirementsDoc = buildRequirementsDocument(result, "prd.md");
    const traceabilityDoc = buildTraceabilityDocument(result);
    const reviewDoc = buildPrdReviewDocument(result, "Needs auth detail.");

    expect(requirementsDoc).toContain("FR-001");
    expect(requirementsDoc).toContain("Acceptance criteria");
    expect(traceabilityDoc).toContain("| Key | Priority | Type | PRD line |");
    expect(reviewDoc).toContain("PENDING HUMAN REVIEW");
    expect(reviewDoc).toContain("- [ ] FR-001");
    expect(reviewDoc).toContain("Needs auth detail.");
  });
});
