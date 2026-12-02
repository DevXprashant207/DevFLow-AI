import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  CircleDashed,
  GitBranch,
  GitPullRequest,
  ListChecks,
  LockKeyhole,
  Users,
} from "lucide-react";
import { getCurrentUser, getProject } from "@/lib/server-api";
import { WorkflowBoard } from "@/components/workflow-board";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/utils";
import { SDLC_STAGES } from "@devflow/workflow";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const [project, user] = await Promise.all([
    getProject(projectId),
    getCurrentUser(),
  ]);

  if (!project) {
    notFound();
  }

  const role =
    user?.organizations.find(
      (organization) => organization.id === project.organization.id,
    )?.role ?? "QA";
  const currentStage = SDLC_STAGES.find(
    (stage) => stage.key === project.workflow?.currentStageKey,
  );
  const completedStages =
    project.workflow?.stages.filter((stage) => stage.status === "COMPLETED")
      .length ?? 0;

  return (
    <div className="space-y-7">
      <div>
        <Link
          href="/projects"
          className="inline-flex items-center gap-1.5 text-[12px] text-ink/45 transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Projects
        </Link>
        <div className="mt-4 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-[30px] font-semibold tracking-[-0.03em]">
                {project.name}
              </h1>
              <Badge tone={statusTone(project.status)}>{project.status}</Badge>
            </div>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/50">
              {project.description ?? "No project description yet."}
            </p>
            <p className="mt-2 text-[11px] text-ink/35">
              {project.organization.name} · Created {formatDate(project.createdAt)} by{" "}
              {project.createdBy.name}
            </p>
          </div>
          <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
            <Link href={`/projects/${projectId}/requirements`}>
              <Button size="sm" variant="secondary">
                <ListChecks className="h-3.5 w-3.5" />
                Requirements workspace
              </Button>
            </Link>
            <div className="flex items-center gap-3 rounded-2xl border border-ink/[0.08] bg-white px-4 py-3 shadow-card">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/35">
                  Current stage
                </p>
                <p className="mt-0.5 text-[13px] font-semibold">
                  {currentStage?.name ?? "Workflow complete"}
                </p>
              </div>
              <span className="grid h-10 w-10 place-items-center rounded-full bg-violet/10 text-[12px] font-semibold text-violet">
                {completedStages}/10
              </span>
            </div>
          </div>
        </div>
      </div>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Requirements",
            value: project.counts.requirements,
            icon: ListChecks,
            hint: "Stage 1–2 output",
          },
          {
            label: "Tasks",
            value: project.counts.tasks,
            icon: CheckCircle2,
            hint: "Stage 7 output",
          },
          {
            label: "Pull requests",
            value: project.counts.pullRequests,
            icon: GitPullRequest,
            hint: "Stage 6 integration",
          },
          {
            label: "Workflow progress",
            value: `${project.workflow?.progress ?? 0}%`,
            icon: CircleDashed,
            hint: `${completedStages} of 10 gates`,
          },
        ].map((item) => (
          <Card key={item.label} className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-ink/45">
                {item.label}
              </span>
              <item.icon className="h-4 w-4 text-ink/25" />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-[-0.03em]">
              {item.value}
            </p>
            <p className="mt-0.5 text-[10px] text-ink/30">{item.hint}</p>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <section>
          {project.workflow ? (
            <WorkflowBoard
              workflow={project.workflow}
              role={role}
              readiness={project.requirementsReadiness}
            />
          ) : (
            <Card className="p-6">
              <h2 className="text-sm font-semibold">No workflow yet</h2>
              <p className="mt-2 text-sm text-ink/50">
                This project has no workflow instance. Create one from the API to
                begin at Requirement Analysis.
              </p>
            </Card>
          )}
        </section>

        <aside className="space-y-4">
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-ink/40" />
              <h2 className="text-[13px] font-semibold">Repository</h2>
            </div>
            {project.repository ? (
              <div className="mt-3">
                <p className="text-[13px] font-medium">
                  {project.repository.fullName}
                </p>
                <p className="mt-0.5 text-[11px] text-ink/40">
                  Default branch: {project.repository.defaultBranch}
                </p>
              </div>
            ) : (
              <>
                <p className="mt-2 text-[12px] leading-5 text-ink/45">
                  No GitHub repository connected. Connection arrives with the
                  GitHub integration phase.
                </p>
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-ink/[0.04] px-3 py-2 text-[11px] text-ink/40">
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Connect in Phase 6
                </div>
              </>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-ink/40" />
              <h2 className="text-[13px] font-semibold">Team access</h2>
            </div>
            <div className="mt-3 space-y-2 text-[12px]">
              <div className="flex items-center justify-between">
                <span className="text-ink/50">Your role</span>
                <span className="font-medium capitalize">
                  {role.toLowerCase().replaceAll("_", " ")}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink/50">Workspace</span>
                <span className="font-medium">{project.organization.name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-ink/50">Approval policy</span>
                <span className="font-medium">Human gate</span>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="text-[13px] font-semibold">Gate discipline</h2>
            <ul className="mt-3 space-y-2.5 text-[12px] leading-5 text-ink/50">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Artifacts are never treated as approval on their own.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Changes requested block downstream stages.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Every approval is recorded with actor and timestamp.
              </li>
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}
