"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Info,
  Loader2,
  LockKeyhole,
  Pencil,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { canApproveRequirements, type OrgRole } from "@devflow/shared";
import type {
  ExtractionIssue,
  RequirementDocument,
  RequirementItem,
  RequirementsWorkspace as Workspace,
} from "@/lib/types";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { cn, formatDate } from "@/lib/utils";

type StatusFilter = "ALL" | "DRAFT" | "APPROVED" | "REJECTED";
type TypeFilter = "ALL" | "FUNCTIONAL" | "NON_FUNCTIONAL";

const STATUS_FILTERS: StatusFilter[] = [
  "ALL",
  "DRAFT",
  "APPROVED",
  "REJECTED",
];

function requirementTone(status: string) {
  if (status === "APPROVED") return "success" as const;
  if (status === "REJECTED") return "danger" as const;
  return "warning" as const;
}

function priorityTone(priority: string) {
  if (priority === "MUST") return "danger" as const;
  if (priority === "SHOULD") return "warning" as const;
  return "neutral" as const;
}

function stageLabel(status: string) {
  return status.toLowerCase().replaceAll("_", " ");
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function blockersFrom(cause: unknown): string[] {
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

export function RequirementsWorkspace({
  projectId,
  projectName,
  role,
  initialWorkspace,
}: {
  projectId: string;
  projectName: string;
  role: string;
  initialWorkspace: Workspace;
}) {
  const router = useRouter();
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [uploadName, setUploadName] = useState("");
  const [uploadContent, setUploadContent] = useState("");
  const [selectedSourceId, setSelectedSourceId] = useState(
    initialWorkspace.documents.find((document) => document.kind === "PRD_SOURCE")
      ?.id ?? "",
  );
  const [reviewNote, setReviewNote] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [editing, setEditing] = useState<{
    id: string;
    title: string;
    description: string;
    priority: RequirementItem["priority"];
    criteria: string;
  } | null>(null);
  const [pendingDecision, setPendingDecision] = useState<{
    id: string;
    key: string;
    decision: "APPROVED" | "REJECTED";
  } | null>(null);
  const [decisionComment, setDecisionComment] = useState("");
  const [viewingDocument, setViewingDocument] =
    useState<RequirementDocument | null>(null);

  const { readiness, insights } = workspace;
  const canReview = canApproveRequirements(role as OrgRole);
  const canEdit = readiness.editable;
  const sources = workspace.documents.filter(
    (document) => document.kind === "PRD_SOURCE",
  );
  const generated = workspace.documents.filter(
    (document) => document.kind !== "PRD_SOURCE",
  );
  const selectedSource = sources.find(
    (document) => document.id === selectedSourceId,
  );
  const filteredRequirements = useMemo(
    () =>
      workspace.requirements.filter((requirement) => {
        const statusMatch =
          statusFilter === "ALL" || requirement.status === statusFilter;
        const typeMatch =
          typeFilter === "ALL" || requirement.type === typeFilter;
        return statusMatch && typeMatch;
      }),
    [workspace.requirements, statusFilter, typeFilter],
  );
  const activeGate =
    readiness.stages.REQUIREMENT_ANALYSIS !== "COMPLETED"
      ? "REQUIREMENT_ANALYSIS"
      : "PRD_REVIEW";

  async function refreshWorkspace() {
    const fresh = await apiRequest<Workspace>(
      `/projects/${projectId}/requirements`,
    );
    setWorkspace(fresh);
    setSelectedSourceId((current) => {
      if (current && fresh.documents.some((document) => document.id === current)) {
        return current;
      }
      return (
        fresh.documents.find((document) => document.kind === "PRD_SOURCE")?.id ??
        ""
      );
    });
    router.refresh();
  }

  async function run(action: string, operation: () => Promise<void>) {
    setBusy(action);
    setError(null);
    setNotice(null);
    try {
      await operation();
    } catch (cause) {
      const blockers = blockersFrom(cause);
      setError(
        blockers.length > 0
          ? `${cause instanceof Error ? cause.message : "The request failed."} ${blockers.join(" ")}`
          : cause instanceof ApiClientError
            ? cause.message
            : "The request failed.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 200_000) {
      setError("This PRD is larger than the 200 KB limit for this phase.");
      return;
    }
    const textFile =
      /\.(md|markdown|txt)$/i.test(file.name) || file.type.startsWith("text/");
    if (!textFile) {
      setError("Upload a Markdown or plain-text PRD. PDF parsing arrives later.");
      return;
    }
    const text = await file.text();
    setUploadContent(text);
    setUploadName(file.name.replace(/\.(md|markdown|txt)$/i, ""));
    setError(null);
  }

  async function uploadPrd() {
    if (canEdit === false) return;
    if (uploadContent.trim().length < 40) {
      setError("Paste or upload a PRD with at least 40 characters.");
      return;
    }
    await run("upload", async () => {
      const document = await apiRequest<RequirementDocument>(
        `/projects/${projectId}/documents`,
        {
          method: "POST",
          body: JSON.stringify({
            name:
              uploadName.trim() ||
              `Product requirements ${new Date().toLocaleDateString()}`,
            content: uploadContent,
            mimeType: "text/markdown",
          }),
        },
      );
      setUploadName("");
      setUploadContent("");
      await refreshWorkspace();
      setSelectedSourceId(document.id);
      setNotice(
        "PRD uploaded. Run extraction to turn it into a structured, reviewable requirement set.",
      );
    });
  }

  async function extractRequirements() {
    if (!selectedSourceId) {
      setError("Select a PRD source document first.");
      return;
    }
    await run("extract", async () => {
      const next = await apiRequest<Workspace>(
        `/projects/${projectId}/requirements/extract`,
        {
          method: "POST",
          body: JSON.stringify({ documentId: selectedSourceId }),
        },
      );
      setWorkspace(next);
      setNotice(
        `Extracted ${next.requirements.length} requirements. Review each one before the gate can be approved.`,
      );
      router.refresh();
    });
  }

  async function saveRequirement() {
    if (!editing) return;
    const criteria = editing.criteria
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    if (criteria.length === 0) {
      setError("Add at least one acceptance criterion.");
      return;
    }

    await run("save", async () => {
      await apiRequest(`/requirements/${editing.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: editing.title,
          description: editing.description,
          priority: editing.priority,
          acceptanceCriteria: criteria,
        }),
      });
      setEditing(null);
      await refreshWorkspace();
      setNotice("Requirement updated and returned to draft for a fresh review.");
    });
  }

  async function confirmDecision() {
    if (!pendingDecision) return;
    await run("decision", async () => {
      await apiRequest(`/requirements/${pendingDecision.id}/decision`, {
        method: "POST",
        body: JSON.stringify({
          decision: pendingDecision.decision,
          ...(decisionComment.trim()
            ? { comment: decisionComment.trim() }
            : {}),
        }),
      });
      setNotice(
        `${pendingDecision.key} ${
          pendingDecision.decision === "APPROVED" ? "approved" : "rejected"
        }. The gate checklist has been updated.`,
      );
      setPendingDecision(null);
      setDecisionComment("");
      await refreshWorkspace();
    });
  }

  async function generateReview() {
    await run("review", async () => {
      const next = await apiRequest<Workspace>(
        `/projects/${projectId}/requirements/review`,
        {
          method: "POST",
          body: JSON.stringify(
            reviewNote.trim() ? { note: reviewNote.trim() } : {},
          ),
        },
      );
      setWorkspace(next);
      setNotice(
        "PRD review artifact generated. Approve the PRD Review gate on the workflow board.",
      );
      router.refresh();
    });
  }

  async function openDocument(document: RequirementDocument) {
    setError(null);
    try {
      const full = await apiRequest<RequirementDocument>(
        `/documents/${document.id}`,
      );
      setViewingDocument(full);
    } catch (cause) {
      setError(
        cause instanceof ApiClientError
          ? cause.message
          : "Unable to load this document.",
      );
    }
  }

  const loadGate = () => (
    <Link
      href={`/projects/${projectId}`}
      className="focus-ring inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-[12px] font-medium text-ink shadow-sm ring-1 ring-ink/10 transition hover:ring-ink/25"
    >
      Open workflow gate
      <ArrowRight className="h-3.5 w-3.5" />
    </Link>
  );

  return (
    <div className="space-y-6">
      {notice ? (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-[12px] leading-5 text-emerald-700"
        >
          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {notice}
        </div>
      ) : null}
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-red-50 px-4 py-3 text-[12px] leading-5 text-red-700"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {error}
        </div>
      ) : null}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Total requirements",
            value: readiness.counts.total,
            hint: "Extracted from the PRD",
          },
          {
            label: "Approved",
            value: readiness.counts.approved,
            hint: "Human sign-off recorded",
          },
          {
            label: "In draft",
            value: readiness.counts.draft,
            hint: "Need a decision",
          },
          {
            label: "Rejected",
            value: readiness.counts.rejected,
            hint: "Out of scope for now",
          },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <p className="text-[11px] font-medium text-ink/45">{item.label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              {item.value}
            </p>
            <p className="mt-0.5 text-[10px] text-ink/30">{item.hint}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet">
                Gate 1
              </p>
              <h2 className="mt-1 text-[15px] font-semibold">
                Requirement Analysis
              </h2>
            </div>
            <Badge tone={statusTone(readiness.stages.REQUIREMENT_ANALYSIS)}>
              {stageLabel(readiness.stages.REQUIREMENT_ANALYSIS)}
            </Badge>
          </div>
          <p className="mt-2 text-[12px] leading-5 text-ink/50">
            A PRD must be extracted, every requirement must receive a human
            decision, and both generated artifacts must exist.
          </p>

          {readiness.stage1Ready ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] leading-5 text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              {readiness.stages.REQUIREMENT_ANALYSIS === "COMPLETED"
                ? "This gate is approved. The requirement baseline and generated artifacts are locked."
                : "Ready for human approval. The gate still needs an explicit approval decision on the workflow board."}
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {readiness.blockers.map((blocker) => (
                <li
                  key={blocker}
                  className="flex items-start gap-2 text-[12px] leading-5 text-amber-700"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {blocker}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {loadGate()}
            <span className="text-[11px] text-ink/35">
              {readiness.counts.approved}/{readiness.counts.total} approved
            </span>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-violet">
                Gate 2
              </p>
              <h2 className="mt-1 text-[15px] font-semibold">PRD Review</h2>
            </div>
            <Badge tone={statusTone(readiness.stages.PRD_REVIEW)}>
              {stageLabel(readiness.stages.PRD_REVIEW)}
            </Badge>
          </div>
          <p className="mt-2 text-[12px] leading-5 text-ink/50">
            The lead generates a review artifact from the approved baseline,
            then signs off the gate. Regenerate it whenever the baseline
            changes.
          </p>

          {readiness.stage2Ready ? (
            <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-3 text-[12px] leading-5 text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              {readiness.stages.PRD_REVIEW === "COMPLETED"
                ? "This gate is approved. The PRD review artifact is locked."
                : "Review artifact present and the requirement baseline is clean. Approve the gate on the workflow board to sign off."}
            </div>
          ) : (
            <ul className="mt-4 space-y-2">
              {readiness.stage2Blockers.map((blocker) => (
                <li
                  key={blocker}
                  className="flex items-start gap-2 text-[12px] leading-5 text-amber-700"
                >
                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {blocker}
                </li>
              ))}
            </ul>
          )}

          {canReview && readiness.stages.PRD_REVIEW === "COMPLETED" ? (
            <p className="mt-4 flex items-center gap-2 rounded-lg bg-ink/[0.04] px-3 py-2 text-[11px] leading-5 text-ink/45">
              <LockKeyhole className="h-3.5 w-3.5 shrink-0" />
              PRD Review is approved. The review artifact is locked for this
              workflow.
            </p>
          ) : canReview ? (
            <div className="mt-4 rounded-xl border border-ink/[0.08] bg-paper/60 p-3.5">
              <label
                htmlFor="review-note"
                className="text-[11px] font-semibold text-ink/60"
              >
                Reviewer note (optional)
              </label>
              <textarea
                id="review-note"
                value={reviewNote}
                onChange={(event) => setReviewNote(event.target.value)}
                placeholder="What should the team know before signing off this PRD?"
                className="focus-ring mt-2 min-h-16 w-full resize-y rounded-lg border border-ink/10 bg-white px-3 py-2 text-[12px] leading-5 placeholder:text-ink/30"
                maxLength={4000}
                disabled={!readiness.stage1Ready}
              />
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={generateReview}
                  disabled={busy !== null || !readiness.stage1Ready}
                >
                  {busy === "review" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5" />
                  )}
                  {readiness.artifacts.prdReviewDoc
                    ? "Regenerate review"
                    : "Generate review"}
                </Button>
                {loadGate()}
              </div>
              {!readiness.stage1Ready ? (
                <p className="mt-2 flex items-center gap-1.5 text-[11px] text-ink/40">
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Finish the requirement review checklist first.
                </p>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-[11px] leading-5 text-amber-700">
              <LockKeyhole className="h-3.5 w-3.5 shrink-0" />
              Generating the PRD review requires Engineering Lead or higher.
            </p>
          )}
        </Card>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <section className="space-y-4">
          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">Requirement baseline</h2>
                <p className="mt-1 text-[12px] text-ink/45">
                  Every statement needs a human decision. Edits reset that
                  requirement to draft.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_FILTERS.map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setStatusFilter(status)}
                    className={cn(
                      "focus-ring rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide transition",
                      statusFilter === status
                        ? "bg-ink text-white"
                        : "bg-ink/[0.05] text-ink/50 hover:bg-ink/[0.09]",
                    )}
                  >
                    {status === "ALL"
                      ? `All ${workspace.requirements.length}`
                      : status.toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-ink/[0.06] pt-3">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-ink/35">
                Type
              </span>
              {(["ALL", "FUNCTIONAL", "NON_FUNCTIONAL"] as TypeFilter[]).map(
                (type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setTypeFilter(type)}
                    className={cn(
                      "focus-ring rounded-full px-2.5 py-1 text-[10px] font-semibold transition",
                      typeFilter === type
                        ? "bg-violet/10 text-violet"
                        : "text-ink/40 hover:bg-ink/[0.05]",
                    )}
                  >
                    {type === "ALL"
                      ? "All types"
                      : type === "FUNCTIONAL"
                        ? "Functional"
                        : "Non-functional"}
                  </button>
                ),
              )}
            </div>
          </Card>

          {!canEdit ? (
            <div className="flex items-start gap-2 rounded-xl bg-amber-50 px-4 py-3 text-[12px] leading-5 text-amber-700">
              <LockKeyhole className="mt-0.5 h-4 w-4 shrink-0" />
              Requirement Analysis is approved, so this baseline is locked for
              the current workflow. The approved artifacts remain available for
              review and PRD sign-off.
            </div>
          ) : null}

          {pendingDecision ? (
            <Card className="border-violet/25 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12px] font-semibold">
                  {pendingDecision.decision === "APPROVED"
                    ? "Approve"
                    : "Reject"}{" "}
                  {pendingDecision.key}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPendingDecision(null);
                    setDecisionComment("");
                  }}
                  className="focus-ring rounded-full p-1 text-ink/35 hover:bg-ink/[0.05] hover:text-ink"
                  aria-label="Cancel decision"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <textarea
                value={decisionComment}
                onChange={(event) => setDecisionComment(event.target.value)}
                placeholder={
                  pendingDecision.decision === "REJECTED"
                    ? "Why is this requirement out of scope? (recommended)"
                    : "Optional sign-off note…"
                }
                className="focus-ring mt-2 min-h-16 w-full resize-y rounded-lg border border-ink/10 bg-paper/50 px-3 py-2 text-[12px] leading-5 placeholder:text-ink/30"
                maxLength={2000}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={
                    pendingDecision.decision === "APPROVED"
                      ? "primary"
                      : "danger"
                  }
                  onClick={confirmDecision}
                  disabled={busy !== null}
                >
                  {busy === "decision" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Check className="h-3.5 w-3.5" />
                  )}
                  Confirm {pendingDecision.decision === "APPROVED" ? "approval" : "rejection"}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setPendingDecision(null);
                    setDecisionComment("");
                  }}
                  disabled={busy !== null}
                >
                  Cancel
                </Button>
              </div>
            </Card>
          ) : null}

          {filteredRequirements.length === 0 ? (
            <EmptyState
              icon={<FileText className="h-5 w-5" />}
              title={
                workspace.requirements.length === 0
                  ? "No requirements extracted yet"
                  : "No requirements match this filter"
              }
              description={
                workspace.requirements.length === 0
                  ? "Upload a PRD and run extraction. DevFlow AI will propose functional requirements, non-functional constraints and acceptance criteria for human review."
                  : "Change the status or type filter to see the rest of the baseline."
              }
            />
          ) : (
            <div className="space-y-3">
              {filteredRequirements.map((requirement) => {
                const editingThis = editing?.id === requirement.id;
                return (
                  <Card key={requirement.id} className="p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-ink px-2 py-0.5 font-mono text-[10px] font-semibold text-white">
                          {requirement.key}
                        </span>
                        <Badge tone={priorityTone(requirement.priority)}>
                          {requirement.priority}
                        </Badge>
                        <Badge
                          tone={
                            requirement.type === "NON_FUNCTIONAL"
                              ? "lime"
                              : "violet"
                          }
                        >
                          {requirement.type === "NON_FUNCTIONAL"
                            ? "Non-functional"
                            : "Functional"}
                        </Badge>
                        <Badge tone={requirementTone(requirement.status)}>
                          {requirement.status}
                        </Badge>
                      </div>
                      <p className="text-[10px] text-ink/30">
                        {requirement.sourceLine
                          ? `PRD line ${requirement.sourceLine}`
                          : "Imported requirement"}
                      </p>
                    </div>

                    {editingThis && editing ? (
                      <div className="mt-4 space-y-3">
                        <div>
                          <label className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">
                            Title
                          </label>
                          <input
                            value={editing.title}
                            onChange={(event) =>
                              setEditing({ ...editing, title: event.target.value })
                            }
                            className="focus-ring mt-1 w-full rounded-lg border border-ink/10 bg-paper/50 px-3 py-2 text-[13px] font-medium"
                            maxLength={160}
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">
                            Description
                          </label>
                          <textarea
                            value={editing.description}
                            onChange={(event) =>
                              setEditing({
                                ...editing,
                                description: event.target.value,
                              })
                            }
                            className="focus-ring mt-1 min-h-24 w-full resize-y rounded-lg border border-ink/10 bg-paper/50 px-3 py-2 text-[12px] leading-5"
                            maxLength={4000}
                          />
                        </div>
                        <div className="grid gap-3 sm:grid-cols-[140px_1fr]">
                          <div>
                            <label className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">
                              Priority
                            </label>
                            <select
                              value={editing.priority}
                              onChange={(event) =>
                                setEditing({
                                  ...editing,
                                  priority: event.target
                                    .value as RequirementItem["priority"],
                                })
                              }
                              className="focus-ring mt-1 h-9 w-full rounded-lg border border-ink/10 bg-paper/50 px-2 text-[12px]"
                            >
                              <option value="MUST">Must</option>
                              <option value="SHOULD">Should</option>
                              <option value="COULD">Could</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold uppercase tracking-wide text-ink/40">
                              Acceptance criteria · one per line
                            </label>
                            <textarea
                              value={editing.criteria}
                              onChange={(event) =>
                                setEditing({
                                  ...editing,
                                  criteria: event.target.value,
                                })
                              }
                              className="focus-ring mt-1 min-h-24 w-full resize-y rounded-lg border border-ink/10 bg-paper/50 px-3 py-2 font-mono text-[11px] leading-5"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            size="sm"
                            onClick={saveRequirement}
                            disabled={busy !== null}
                          >
                            {busy === "save" ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Save as draft
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setEditing(null)}
                            disabled={busy !== null}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <h3 className="mt-3 text-[14px] font-semibold leading-5">
                          {requirement.title}
                        </h3>
                        <p className="mt-1.5 text-[12px] leading-5 text-ink/55">
                          {requirement.description}
                        </p>

                        <div className="mt-3 rounded-lg bg-ink/[0.03] p-3">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/35">
                            Acceptance criteria
                            {requirement.inferredCriteria ? (
                              <span className="ml-2 font-normal normal-case text-amber-600">
                                inferred — needs confirmation
                              </span>
                            ) : null}
                          </p>
                          <ul className="mt-1.5 space-y-1">
                            {requirement.acceptanceCriteria.map(
                              (criterion, index) => (
                                <li
                                  key={`${requirement.id}-criterion-${index}`}
                                  className="flex gap-2 text-[11px] leading-5 text-ink/55"
                                >
                                  <Check className="mt-1 h-3 w-3 shrink-0 text-emerald-600" />
                                  {criterion}
                                </li>
                              ),
                            )}
                          </ul>
                        </div>

                        {requirement.reviewComment ? (
                          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] leading-5 text-red-700">
                            Reviewer note: {requirement.reviewComment}
                          </p>
                        ) : null}

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink/[0.06] pt-3">
                          <div className="flex items-center gap-2 text-[10px] text-ink/35">
                            {requirement.status === "APPROVED" ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                Approved {formatDate(requirement.reviewedAt)}
                              </>
                            ) : requirement.status === "REJECTED" ? (
                              <>
                                <X className="h-3.5 w-3.5 text-red-500" />
                                Rejected {formatDate(requirement.reviewedAt)}
                              </>
                            ) : (
                              <>
                                <Info className="h-3.5 w-3.5" />
                                Awaiting a human decision
                              </>
                            )}
                          </div>

                          {canEdit ? (
                            <div className="flex flex-wrap gap-1.5">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() =>
                                  setEditing({
                                    id: requirement.id,
                                    title: requirement.title,
                                    description: requirement.description,
                                    priority: requirement.priority,
                                    criteria:
                                      requirement.acceptanceCriteria.join("\n"),
                                  })
                                }
                                disabled={busy !== null}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                                Edit
                              </Button>
                              {canReview ? (
                                <>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() =>
                                      setPendingDecision({
                                        id: requirement.id,
                                        key: requirement.key,
                                        decision: "APPROVED",
                                      })
                                    }
                                    disabled={busy !== null}
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="secondary"
                                    onClick={() =>
                                      setPendingDecision({
                                        id: requirement.id,
                                        key: requirement.key,
                                        decision: "REJECTED",
                                      })
                                    }
                                    disabled={busy !== null}
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    Reject
                                  </Button>
                                </>
                              ) : (
                                <span className="text-[10px] text-ink/35">
                                  Approval needs Engineering Lead or higher
                                </span>
                              )}
                            </div>
                          ) : null}
                        </div>
                      </>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-ink/40" />
              <h2 className="text-[13px] font-semibold">PRD source</h2>
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-ink/45">
              Paste a PRD, or upload Markdown / plain text. PDF parsing arrives
              in a later phase.
            </p>

            <label className="focus-ring mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-ink/15 bg-paper/60 px-3 py-4 text-[11px] font-medium text-ink/50 transition hover:border-violet/30 hover:text-ink">
              <Upload className="h-3.5 w-3.5" />
              Choose a .md or .txt file
              <input
                type="file"
                accept=".md,.markdown,.txt,text/markdown,text/plain"
                className="sr-only"
                disabled={!canEdit}
                onChange={(event) => {
                  void handleFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>

            <input
              value={uploadName}
              onChange={(event) => setUploadName(event.target.value)}
              placeholder="PRD name"
              className="focus-ring mt-3 w-full rounded-lg border border-ink/10 bg-paper/50 px-3 py-2 text-[12px]"
              maxLength={160}
              disabled={!canEdit}
            />
            <textarea
              value={uploadContent}
              onChange={(event) => setUploadContent(event.target.value)}
              placeholder="Paste the product requirements here…"
              className="focus-ring mt-2 min-h-40 w-full resize-y rounded-lg border border-ink/10 bg-paper/50 px-3 py-2 font-mono text-[11px] leading-5 placeholder:text-ink/30"
              maxLength={200_000}
              disabled={!canEdit}
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[10px] text-ink/30">
                {uploadContent.length.toLocaleString()} / 200,000 characters
              </span>
              <Button
                size="sm"
                onClick={uploadPrd}
                disabled={busy !== null || !canEdit}
              >
                {busy === "upload" ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                Upload PRD
              </Button>
            </div>

            {sources.length > 0 ? (
              <div className="mt-5 border-t border-ink/[0.06] pt-4">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink/35">
                  Source documents
                </p>
                <div className="mt-2 space-y-2">
                  {sources.map((document) => {
                    const selected = document.id === selectedSourceId;
                    return (
                      <button
                        key={document.id}
                        type="button"
                        onClick={() => setSelectedSourceId(document.id)}
                        className={cn(
                          "focus-ring w-full rounded-xl border px-3 py-2.5 text-left transition",
                          selected
                            ? "border-violet/30 bg-violet/[0.04]"
                            : "border-ink/[0.07] bg-white hover:border-ink/20",
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="truncate text-[12px] font-medium">
                            {document.name}
                          </span>
                          {selected ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-violet" />
                          ) : null}
                        </div>
                        <p className="mt-0.5 text-[10px] text-ink/35">
                          {formatBytes(document.sizeBytes)} ·{" "}
                          {formatDate(document.createdAt)}
                        </p>
                      </button>
                    );
                  })}
                </div>
                <Button
                  size="sm"
                  className="mt-3 w-full"
                  onClick={extractRequirements}
                  disabled={
                    busy !== null || !canEdit || selectedSource === undefined
                  }
                >
                  {busy === "extract" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Extract requirements
                </Button>
                {!canEdit ? (
                  <p className="mt-2 flex items-center gap-1.5 text-[10px] text-ink/35">
                    <LockKeyhole className="h-3 w-3" />
                    Gate approved — baseline locked.
                  </p>
                ) : null}
              </div>
            ) : null}
          </Card>

          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[13px] font-semibold">Generated artifacts</h2>
              <Badge tone="neutral">{generated.length}</Badge>
            </div>
            <div className="mt-3 space-y-2">
              {[
                {
                  kind: "REQUIREMENTS" as const,
                  label: "product-requirements.md",
                },
                {
                  kind: "TRACEABILITY" as const,
                  label: "traceability.md",
                },
                { kind: "PRD_REVIEW" as const, label: "prd-review.md" },
              ].map((item) => {
                const document = generated.find(
                  (entry) => entry.kind === item.kind,
                );
                return (
                  <div
                    key={item.kind}
                    className="flex items-center justify-between gap-2 rounded-lg bg-ink/[0.03] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-3.5 w-3.5 shrink-0 text-ink/35" />
                      <span className="truncate font-mono text-[10px] text-ink/60">
                        {item.label}
                      </span>
                    </div>
                    {document ? (
                      <button
                        type="button"
                        onClick={() => openDocument(document)}
                        className="focus-ring shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold text-violet hover:bg-violet/10"
                      >
                        View
                      </button>
                    ) : (
                      <span className="shrink-0 text-[10px] text-ink/30">
                        Missing
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="mt-3 text-[10px] leading-4 text-ink/35">
              Artifacts are evidence, not approval. Human decisions remain the
              only way a gate advances.
            </p>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-ink/40" />
              <h2 className="text-[13px] font-semibold">Automated pre-review</h2>
            </div>

            {insights ? (
              <>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  {[
                    { label: "Functional", value: insights.summary.functional },
                    {
                      label: "Non-functional",
                      value: insights.summary.nonFunctional,
                    },
                    {
                      label: "Inferred AC",
                      value: insights.summary.inferredCriteria,
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg bg-ink/[0.03] px-2 py-2"
                    >
                      <p className="text-[15px] font-semibold">{item.value}</p>
                      <p className="mt-0.5 text-[9px] uppercase tracking-wide text-ink/35">
                        {item.label}
                      </p>
                    </div>
                  ))}
                </div>

                <div className="mt-3 space-y-2">
                  {insights.issues.length === 0 ? (
                    <p className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-[11px] leading-5 text-emerald-700">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      No automated issues detected. Human review is still
                      required.
                    </p>
                  ) : (
                    insights.issues.map((issue: ExtractionIssue) => (
                      <div
                        key={issue.code}
                        className={cn(
                          "rounded-lg px-3 py-2 text-[11px] leading-5",
                          issue.severity === "warning"
                            ? "bg-amber-50 text-amber-800"
                            : "bg-ink/[0.03] text-ink/60",
                        )}
                      >
                        <p className="flex items-center gap-1.5 font-semibold">
                          {issue.severity === "warning" ? (
                            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <Info className="h-3.5 w-3.5 shrink-0" />
                          )}
                          {issue.code.replaceAll("_", " ").toLowerCase()}
                        </p>
                        <p className="mt-1">{issue.message}</p>
                        <p className="mt-1 opacity-75">{issue.suggestion}</p>
                      </div>
                    ))
                  )}
                </div>
              </>
            ) : (
              <p className="mt-2 text-[12px] leading-5 text-ink/45">
                Extract the PRD to run the automated coverage and ambiguity
                pre-review. It never replaces human sign-off.
              </p>
            )}
          </Card>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-ink/[0.06] bg-white px-4 py-3 text-[11px] text-ink/40">
        <span>
          Project: <span className="font-medium text-ink/65">{projectName}</span>
          {activeGate === "REQUIREMENT_ANALYSIS"
            ? " · Requirement Analysis is the active gate"
            : " · PRD Review is the active gate"}
        </span>
        <Link
          href={`/projects/${projectId}`}
          className="focus-ring inline-flex items-center gap-1.5 font-medium text-violet hover:underline"
        >
          Back to workflow
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {viewingDocument ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={viewingDocument.name}
          onClick={() => setViewingDocument(null)}
        >
          <div
            className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-ink/[0.08] px-5 py-4">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wide text-ink/35">
                  {viewingDocument.kind.replaceAll("_", " ")}
                </p>
                <h3 className="mt-0.5 text-sm font-semibold">
                  {viewingDocument.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingDocument(null)}
                className="focus-ring rounded-full p-1.5 text-ink/40 hover:bg-ink/[0.05] hover:text-ink"
                aria-label="Close document"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <pre className="flex-1 overflow-auto whitespace-pre-wrap px-5 py-4 text-[12px] leading-6 text-ink/70">
              {viewingDocument.content ??
                "This document has no stored content in this phase."}
            </pre>
          </div>
        </div>
      ) : null}
    </div>
  );
}
