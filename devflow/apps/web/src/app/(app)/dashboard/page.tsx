import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CircleAlert,
  FolderKanban,
  GitPullRequest,
  Plus,
  Sparkles,
  TestTube2,
} from "lucide-react";
import { getDashboard } from "@/lib/server-api";
import { Card } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { formatRelative } from "@/lib/utils";
import { SDLC_STAGES } from "@devflow/workflow";

function stageName(key: string | null) {
  if (!key) return "Not started";
  return SDLC_STAGES.find((stage) => stage.key === key)?.name ?? key;
}

export default async function DashboardPage() {
  const dashboard = await getDashboard();

  if (!dashboard) {
    return (
      <Card className="p-8">
        <h1 className="text-lg font-semibold">Dashboard unavailable</h1>
        <p className="mt-2 text-sm text-ink/55">
          The API could not be reached. Make sure the API and database are
          running, then refresh.
        </p>
      </Card>
    );
  }

  const { metrics, projects, recentActivity } = dashboard;
  const cards = [
    {
      label: "Active projects",
      value: metrics.activeProjects,
      icon: FolderKanban,
      hint: `${metrics.totalProjects} total`,
    },
    {
      label: "Pending approvals",
      value: metrics.pendingApprovals,
      icon: Activity,
      hint: "Human gates waiting",
    },
    {
      label: "Running agents",
      value: metrics.runningAgentRuns,
      icon: Sparkles,
      hint: "Phase 5 activates",
    },
    {
      label: "Open pull requests",
      value: metrics.openPullRequests,
      icon: GitPullRequest,
      hint: "Phase 6 activates",
    },
  ];

  return (
    <div className="space-y-8">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet">
            Overview
          </p>
          <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.03em]">
            Delivery, at a glance.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink/50">
            Track active projects, approval gates and the next stage of every
            SDLC workflow.
          </p>
        </div>
        <Link href="/projects/new">
          <Button>
            <Plus className="h-4 w-4" />
            New project
          </Button>
        </Link>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-ink/45">
                {card.label}
              </span>
              <card.icon className="h-4 w-4 text-ink/30" />
            </div>
            <p className="mt-3 text-[30px] font-semibold tracking-[-0.04em]">
              {card.value}
            </p>
            <p className="mt-1 text-[11px] text-ink/35">{card.hint}</p>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[1.55fr_1fr]">
        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Projects</h2>
            <Link
              href="/projects"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-violet hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {projects.length === 0 ? (
            <EmptyState
              icon={<FolderKanban className="h-5 w-5" />}
              title="No projects yet"
              description="Create your first project to start a ten-stage SDLC workflow."
              action={
                <Link href="/projects/new">
                  <Button size="sm">
                    <Plus className="h-4 w-4" />
                    Create project
                  </Button>
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {projects.map((project) => (
                <Link key={project.id} href={`/projects/${project.id}`}>
                  <Card className="group p-5 transition hover:border-violet/25 hover:shadow-lg">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="truncate text-[15px] font-semibold">
                            {project.name}
                          </h3>
                          <Badge tone={statusTone(project.status)}>
                            {project.status}
                          </Badge>
                        </div>
                        <p className="mt-1 line-clamp-1 text-[13px] text-ink/45">
                          {project.description ?? "No description yet."}
                        </p>
                      </div>
                      <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink/25 transition group-hover:translate-x-0.5 group-hover:text-violet" />
                    </div>
                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-ink/45">
                      <span>
                        Stage:{" "}
                        <span className="font-medium text-ink/70">
                          {stageName(project.workflow?.currentStageKey ?? null)}
                        </span>
                      </span>
                      <span>{project.requirementCount} requirements</span>
                      <span>{project.taskCount} tasks</span>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div>
          <h2 className="mb-3 text-sm font-semibold">Recent activity</h2>
          <Card className="divide-y divide-ink/[0.06]">
            {recentActivity.length === 0 ? (
              <p className="p-5 text-sm text-ink/45">No activity recorded yet.</p>
            ) : (
              recentActivity.map((item) => (
                <div key={item.id} className="flex gap-3 p-4">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink/[0.05] text-ink/45">
                    <Activity className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] leading-5 text-ink/75">
                      {item.message}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink/35">
                      {item.actor?.name ?? "System"} · {item.project.name} ·{" "}
                      {formatRelative(item.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card className="mt-4 p-5">
            <div className="flex items-center gap-2 text-ink/60">
              <TestTube2 className="h-4 w-4" />
              <h3 className="text-[13px] font-semibold">Quality signals</h3>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-xl font-semibold text-emerald-700">
                  {metrics.completedTasks}
                </p>
                <p className="text-[11px] text-emerald-700/70">Tasks completed</p>
              </div>
              <div className="rounded-xl bg-red-50 p-3">
                <p className="text-xl font-semibold text-red-700">
                  {metrics.failedExecutions}
                </p>
                <p className="text-[11px] text-red-700/70">Failed executions</p>
              </div>
            </div>
            <p className="mt-3 flex items-start gap-2 text-[11px] leading-5 text-ink/35">
              <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Agent execution and QA signals activate in later phases. The
              counters are wired now so the shell stays honest.
            </p>
          </Card>
        </div>
      </section>
    </div>
  );
}
