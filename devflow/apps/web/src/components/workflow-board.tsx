"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  CircleDot,
  Loader2,
  LockKeyhole,
  MessageSquareWarning,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { hasAtLeastRole, type OrgRole } from "@devflow/shared";
import type {
  RequirementReadiness,
  Workflow,
  WorkflowStage,
} from "@/lib/types";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge, statusTone } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn, formatDate } from "@/lib/utils";

function approvalBlockers(cause: unknown): string[] {
  if (!(cause instanceof ApiClientError)) return [];
  const details = cause.details;
  if (!details || typeof details !== "object" || !("blockers" in details)) {
    return [];
  }
  const blockers = (details as { blockers?: unknown }).blockers;
  return Array.isArray(blockers)
    ? blockers.filter((item): item is string => typeof item === "string")
    : [];
}

export function WorkflowBoard({
  workflow,
  role,
  readiness,
}: {
  workflow: Workflow;
  role: string;
  readiness: RequirementReadiness | null;
}) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [blockers, setBlockers] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, setPending] = useState<"APPROVED" | "CHANGES_REQUESTED" | null>(
    null,
  );
  const [expanded, setExpanded] = useState<string | null>(
    workflow.currentStageKey,
  );

  const current = workflow.stages.find(
    (stage) => stage.status === "RUNNING" || stage.status === "WAITING_FOR_APPROVAL",
  );
  const requirementStage =
    current?.key === "REQUIREMENT_ANALYSIS" || current?.key === "PRD_REVIEW";
  const currentBlockers =
    current?.key === "REQUIREMENT_ANALYSIS"
      ? (readiness?.blockers ?? [])
      : current?.key === "PRD_REVIEW"
        ? (readiness?.stage2Blockers ?? [])
        : [];
  const currentReady =
    current?.key === "REQUIREMENT_ANALYSIS"
      ? (readiness?.stage1Ready ?? true)
      : current?.key === "PRD_REVIEW"
        ? (readiness?.stage2Ready ?? true)
        : true;

  async function decide(
    stage: WorkflowStage,
    decision: "APPROVED" | "CHANGES_REQUESTED",
  ) {
    if (decision === "CHANGES_REQUESTED" && comment.trim().length === 0) {
      setError("Add a short note so the next pass knows what to change.");
      return;
    }

    setError(null);
    setBlockers([]);
    setNotice(null);
    setPending(decision);
    try {
      const updated = await apiRequest<Workflow>(
        `/workflows/${workflow.id}/stages/${stage.key}/decision`,
        {
          method: "POST",
          body: JSON.stringify({
            decision,
            ...(comment.trim() ? { comment: comment.trim() } : {}),
          }),
        },
      );
      setComment("");
      setExpanded(updated.currentStageKey ?? stage.key);
      setNotice(
        decision === "APPROVED"
          ? `${stage.name} approved. The next stage is now the active gate.`
          : `Changes requested on ${stage.name}. The stage stays open until it is approved.`,
      );
      router.refresh();
    } catch (cause) {
      setBlockers(approvalBlockers(cause));
      setError(
        cause instanceof ApiClientError
          ? cause.message
          : "Unable to record this decision.",
      );
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="rounded-2xl border border-ink/[0.08] bg-white shadow-card">
      <div className="flex flex-col gap-4 border-b border-ink/[0.07] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold">SDLC workflow</h2>
            <Badge tone={statusTone(workflow.status)}>{workflow.status}</Badge>
          </div>
          <p className="mt-1 text-[12px] text-ink/45">
            Scope: <span className="capitalize">{workflow.scope}</span> · Started{" "}
            {formatDate(workflow.startedAt)}
          </p>
        </div>
        <div className="w-full sm:w-44">
          <div className="flex items-center justify-between text-[11px] text-ink/40">
            <span>Progress</span>
            <span className="font-semibold text-ink/65">{workflow.progress}%</span>
          </div>
          <Progress value={workflow.progress} className="mt-1.5" />
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className="mx-3 mt-3 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-[12px] leading-5 text-emerald-700 sm:mx-5 sm:mt-5"
        >
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {notice}
        </div>
      ) : null}

      <ol className="p-3 sm:p-5">
        {workflow.stages.map((stage, index) => {
          const isCurrent = current?.key === stage.key;
          const complete = stage.status === "COMPLETED";
          const isLast = index === workflow.stages.length - 1;
          const canApprove = hasAtLeastRole(
            role as OrgRole,
            stage.minimumApproverRole as OrgRole,
          );
          const open = expanded === stage.key;

          return (
            <li key={stage.key} className="relative flex gap-3 sm:gap-4">
              {!isLast ? (
                <span
                  className={cn(
                    "absolute left-[15px] top-8 h-[calc(100%-1rem)] w-px",
                    complete ? "bg-emerald-200" : "bg-ink/10",
                  )}
                  aria-hidden
                />
              ) : null}

              <div className="relative z-10 shrink-0 pt-1">
                <span
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-full border text-[11px] font-semibold",
                    complete
                      ? "border-emerald-200 bg-emerald-50 text-emerald-600"
                      : isCurrent
                        ? "border-violet/30 bg-violet/10 text-violet"
                        : "border-ink/10 bg-paper text-ink/35",
                  )}
                >
                  {complete ? (
                    <Check className="h-4 w-4" />
                  ) : isCurrent ? (
                    <CircleDot className="h-4 w-4" />
                  ) : (
                    String(stage.order).padStart(2, "0")
                  )}
                </span>
              </div>

              <div
                className={cn(
                  "mb-2 min-w-0 flex-1 rounded-xl border transition",
                  isCurrent
                    ? "border-violet/25 bg-violet/[0.035]"
                    : "border-transparent bg-transparent",
                )}
              >
                <button
                  type="button"
                  onClick={() => setExpanded(open ? null : stage.key)}
                  className="flex w-full items-start justify-between gap-3 px-3.5 py-3 text-left"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={cn(
                          "text-[13px] font-semibold",
                          complete || isCurrent ? "text-ink" : "text-ink/45",
                        )}
                      >
                        {stage.name}
                      </p>
                      {isCurrent ? (
                        <Badge tone="violet">Current gate</Badge>
                      ) : complete ? (
                        <Badge tone="success">Approved</Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-1 text-[11px] text-ink/40">
                      {stage.description}
                    </p>
                  </div>
                  <ChevronDown
                    className={cn(
                      "mt-0.5 h-4 w-4 shrink-0 text-ink/25 transition",
                      open && "rotate-180",
                    )}
                  />
                </button>

                {open ? (
                  <div className="px-3.5 pb-4">
                    <div className="grid gap-3 rounded-lg bg-white/70 p-3 text-[11px] sm:grid-cols-2">
                      <div>
                        <p className="font-semibold uppercase tracking-wide text-ink/35">
                          Locked skill
                        </p>
                        <p className="mt-1 font-mono text-ink/65">{stage.skill}</p>
                      </div>
                      <div>
                        <p className="font-semibold uppercase tracking-wide text-ink/35">
                          Approver
                        </p>
                        <p className="mt-1 capitalize text-ink/65">
                          {stage.minimumApproverRole.toLowerCase().replaceAll("_", " ")}
                          {" or higher"}
                        </p>
                      </div>
                      <div className="sm:col-span-2">
                        <p className="font-semibold uppercase tracking-wide text-ink/35">
                          Artifacts
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {stage.artifacts.length === 0 ? (
                            <span className="text-ink/40">
                              Source code and a reviewable change set
                            </span>
                          ) : (
                            stage.artifacts.map((artifact) => (
                              <span
                                key={artifact}
                                className="rounded-md bg-ink/[0.05] px-2 py-0.5 font-mono text-[10px] text-ink/55"
                              >
                                {artifact}
                              </span>
                            ))
                          )}
                        </div>
                      </div>
                    </div>

                    {isCurrent ? (
                      <div className="mt-3 rounded-xl border border-ink/[0.08] bg-white p-3.5">
                        <p className="flex items-center gap-2 text-[12px] font-semibold text-ink/70">
                          <ShieldCheck className="h-4 w-4 text-violet" />
                          This stage needs your decision
                        </p>

                        {requirementStage ? (
                          <div className="mt-3 rounded-lg border border-ink/[0.08] bg-paper/60 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-[11px] font-semibold text-ink/60">
                                Gate readiness
                              </p>
                              <Link
                                href={`/projects/${workflow.projectId}/requirements`}
                                className="focus-ring inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-violet hover:bg-violet/10"
                              >
                                Open requirements workspace
                                <ArrowRight className="h-3 w-3" />
                              </Link>
                            </div>
                            {currentReady ? (
                              <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-5 text-emerald-700">
                                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                Checklist complete. This gate still needs your
                                explicit human approval.
                              </p>
                            ) : (
                              <ul className="mt-2 space-y-1">
                                {currentBlockers.map((blocker) => (
                                  <li
                                    key={blocker}
                                    className="flex items-start gap-1.5 text-[11px] leading-5 text-amber-700"
                                  >
                                    <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                                    {blocker}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        ) : null}

                        {canApprove ? (
                          <>
                            <textarea
                              value={comment}
                              onChange={(event) => setComment(event.target.value)}
                              placeholder="Optional approval note, or required context when requesting changes…"
                              className="focus-ring mt-3 min-h-20 w-full resize-y rounded-lg border border-ink/10 bg-paper/50 px-3 py-2.5 text-[12px] leading-5 placeholder:text-ink/30"
                              maxLength={2000}
                            />
                            {error ? (
                              <div className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-[11px] leading-5 text-red-700">
                                <p className="flex items-center gap-1.5">
                                  <MessageSquareWarning className="h-3.5 w-3.5 shrink-0" />
                                  {error}
                                </p>
                                {blockers.length > 0 ? (
                                  <ul className="mt-1 space-y-0.5 pl-5">
                                    {blockers.map((blocker) => (
                                      <li key={blocker} className="list-disc">
                                        {blocker}
                                      </li>
                                    ))}
                                  </ul>
                                ) : null}
                              </div>
                            ) : null}
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                onClick={() => decide(stage, "APPROVED")}
                                disabled={pending !== null || !currentReady}
                              >
                                {pending === "APPROVED" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                Approve stage
                              </Button>
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={() =>
                                  decide(stage, "CHANGES_REQUESTED")
                                }
                                disabled={pending !== null}
                              >
                                {pending === "CHANGES_REQUESTED" ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <MessageSquareWarning className="h-3.5 w-3.5" />
                                )}
                                Request changes
                              </Button>
                            </div>
                          </>
                        ) : (
                          <p className="mt-2 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-700">
                            <LockKeyhole className="h-3.5 w-3.5 shrink-0" />
                            Your role can view this gate, but approval requires{" "}
                            {stage.minimumApproverRole
                              .toLowerCase()
                              .replaceAll("_", " ")}{" "}
                            or higher.
                          </p>
                        )}
                      </div>
                    ) : complete ? (
                      <p className="mt-3 flex items-center gap-2 text-[11px] text-emerald-700">
                        <Check className="h-3.5 w-3.5" />
                        Approved {formatDate(stage.approvedAt)}
                        {stage.comment ? ` · ${stage.comment}` : ""}
                      </p>
                    ) : (
                      <p className="mt-3 flex items-center gap-2 text-[11px] text-ink/35">
                        <LockKeyhole className="h-3.5 w-3.5" />
                        Locked until the previous stage is approved.
                      </p>
                    )}
                  </div>
                ) : null}
              </div>
            </li>
          );
        })}
      </ol>

      {workflow.status === "COMPLETED" ? (
        <div className="m-3 mt-0 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-[12px] text-emerald-700 sm:m-5 sm:mt-0">
          <Sparkles className="h-4 w-4" />
          Workflow complete. Every stage has an explicit human approval on record.
        </div>
      ) : null}
    </div>
  );
}
