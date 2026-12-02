import { describe, expect, it } from "vitest";
import {
  applyStageDecision,
  createInitialSteps,
  currentStep,
  progressPercent,
  workflowStatusFromSteps,
} from "./engine";

describe("SDLC workflow engine", () => {
  it("starts the first stage as running and the rest as pending", () => {
    const steps = createInitialSteps("fullstack");
    expect(steps).toHaveLength(10);
    expect(steps[0]?.status).toBe("RUNNING");
    expect(steps.slice(1).every((step) => step.status === "PENDING")).toBe(true);
    expect(currentStep(steps)?.key).toBe("REQUIREMENT_ANALYSIS");
  });

  it("advances only after an authorised approval", () => {
    const steps = createInitialSteps("fullstack");
    const result = applyStageDecision(
      steps,
      "REQUIREMENT_ANALYSIS",
      "APPROVED",
      "ENGINEERING_LEAD",
      "PRD is complete",
    );
    expect(result.workflowComplete).toBe(false);
    expect(result.nextStage?.key).toBe("PRD_REVIEW");
    expect(result.steps[0]?.status).toBe("COMPLETED");
    expect(result.steps[1]?.status).toBe("RUNNING");
    expect(progressPercent(result.steps)).toBe(10);
  });

  it("rejects approval from a role below the stage minimum", () => {
    const steps = createInitialSteps("fullstack");
    expect(() =>
      applyStageDecision(steps, "REQUIREMENT_ANALYSIS", "APPROVED", "QA"),
    ).toThrow(/cannot approve/i);
  });

  it("returns the stage to running when changes are requested", () => {
    const steps = createInitialSteps("fullstack").map((step, index) =>
      index === 0 ? { ...step, status: "WAITING_FOR_APPROVAL" as const } : step,
    );
    const result = applyStageDecision(
      steps,
      "REQUIREMENT_ANALYSIS",
      "CHANGES_REQUESTED",
      "ENGINEERING_LEAD",
      "Missing edge cases",
    );
    expect(result.steps[0]?.status).toBe("RUNNING");
    expect(result.workflowComplete).toBe(false);
  });

  it("completes the workflow after the final approval", () => {
    const steps = createInitialSteps("fullstack");
    for (const step of steps) {
      step.status = "COMPLETED";
    }
    const last = steps[steps.length - 1]!;
    last.status = "RUNNING";
    const result = applyStageDecision(steps, last.key, "APPROVED", "QA");
    expect(result.workflowComplete).toBe(true);
    expect(workflowStatusFromSteps(result.steps)).toBe("COMPLETED");
  });
});
