import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FolderKanban, Plus } from "lucide-react";
import { getCurrentUser, getProjects } from "@/lib/server-api";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { formatDate } from "@/lib/utils";
import { SDLC_STAGES } from "@devflow/workflow";

export const metadata: Metadata = { title: "Projects" };

function stageName(key: string | null) {
  return SDLC_STAGES.find((stage) => stage.key === key)?.name ?? "Not started";
}

export default async function ProjectsPage() {
  const user = await getCurrentUser();
  const groups = await Promise.all(
    (user?.organizations ?? []).map(async (organization) => ({
      organization,
      projects: (await getProjects(organization.id)) ?? [],
    })),
  );
  const totalProjects = groups.reduce(
    (count, group) => count + group.projects.length,
    0,
  );

  return (
    <div className="space-y-7">
      <header className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet">
            Projects
          </p>
          <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.03em]">
            Engineering workspaces.
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-ink/50">
            Every project carries its own requirements, task plan, SDLC
            workflow and repository connection.
          </p>
        </div>
        <Link href="/projects/new">
          <Button>
            <Plus className="h-4 w-4" />
            New project
          </Button>
        </Link>
      </header>

      {totalProjects === 0 ? (
        <EmptyState
          icon={<FolderKanban className="h-5 w-5" />}
          title="No projects in this workspace"
          description="Create a project to start at Requirement Analysis. The workflow and approval gates come with it."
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
        groups.map((group) =>
          group.projects.length === 0 ? null : (
            <section key={group.organization.id}>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-semibold">
                  {group.organization.name}
                </h2>
                <span className="text-[11px] text-ink/35">
                  {group.projects.length} project
                  {group.projects.length === 1 ? "" : "s"}
                </span>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {group.projects.map((project) => (
                  <Link key={project.id} href={`/projects/${project.id}`}>
                    <Card className="group h-full p-5 transition hover:-translate-y-0.5 hover:border-violet/25 hover:shadow-lg">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="truncate text-[15px] font-semibold">
                              {project.name}
                            </h3>
                            <Badge tone={statusTone(project.status)}>
                              {project.status}
                            </Badge>
                          </div>
                          <p className="mt-1.5 line-clamp-2 text-[13px] leading-5 text-ink/45">
                            {project.description ?? "No description yet."}
                          </p>
                        </div>
                        <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-ink/25 transition group-hover:translate-x-0.5 group-hover:text-violet" />
                      </div>

                      <div className="mt-5 rounded-xl bg-ink/[0.03] px-3.5 py-3">
                        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/35">
                          Current stage
                        </p>
                        <p className="mt-1 text-[13px] font-medium">
                          {stageName(project.workflow?.currentStageKey ?? null)}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between text-[11px] text-ink/40">
                        <span>
                          {project.requirementCount} requirements ·{" "}
                          {project.taskCount} tasks
                        </span>
                        <span>{formatDate(project.createdAt)}</span>
                      </div>
                    </Card>
                  </Link>
                ))}
              </div>
            </section>
          ),
        )
      )}
    </div>
  );
}
