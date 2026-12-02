import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileSearch } from "lucide-react";
import {
  getCurrentUser,
  getProject,
  getRequirementsWorkspace,
} from "@/lib/server-api";
import { RequirementsWorkspace } from "@/components/requirements-workspace";
import { Badge, statusTone } from "@/components/ui/badge";

export const metadata: Metadata = { title: "Requirement Intelligence" };

export default async function ProjectRequirementsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const [project, workspace, user] = await Promise.all([
    getProject(projectId),
    getRequirementsWorkspace(projectId),
    getCurrentUser(),
  ]);

  if (!project || !workspace) {
    notFound();
  }

  const role =
    user?.organizations.find(
      (organization) => organization.id === project.organization.id,
    )?.role ?? "QA";

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/projects/${projectId}`}
          className="inline-flex items-center gap-1.5 text-[12px] text-ink/45 transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {project.name}
        </Link>
        <div className="mt-4 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet">
                Requirement intelligence
              </p>
              <Badge
                tone={statusTone(
                  workspace.readiness.stages.REQUIREMENT_ANALYSIS,
                )}
              >
                {workspace.readiness.stages.REQUIREMENT_ANALYSIS
                  .toLowerCase()
                  .replaceAll("_", " ")}
              </Badge>
            </div>
            <h1 className="mt-2 text-[30px] font-semibold tracking-[-0.03em]">
              Turn the PRD into a signed-off baseline.
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/50">
              Upload the product requirements, review every extracted statement,
              and generate traceable artifacts. No stage advances without a human
              decision.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-ink/[0.08] bg-white px-4 py-3 shadow-card">
            <FileSearch className="h-5 w-5 text-violet" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-ink/35">
                Review queue
              </p>
              <p className="mt-0.5 text-[13px] font-semibold">
                {workspace.readiness.counts.draft} draft ·{" "}
                {workspace.readiness.counts.approved} approved
              </p>
            </div>
          </div>
        </div>
      </div>

      <RequirementsWorkspace
        projectId={projectId}
        projectName={project.name}
        role={role}
        initialWorkspace={workspace}
      />
    </div>
  );
}
