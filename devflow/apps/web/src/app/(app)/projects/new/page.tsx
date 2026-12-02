import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/server-api";
import { NewProjectForm } from "@/components/new-project-form";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "New project" };

export default async function NewProjectPage() {
  const user = await getCurrentUser();

  return (
    <div className="mx-auto max-w-2xl">
      <Link
        href="/projects"
        className="inline-flex items-center gap-1.5 text-[12px] text-ink/45 transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to projects
      </Link>
      <div className="mt-5">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-violet">
          New project
        </p>
        <h1 className="mt-2 text-[28px] font-semibold tracking-[-0.03em]">
          Give the work a home.
        </h1>
        <p className="mt-2 text-sm leading-6 text-ink/50">
          A project binds requirements, tasks, workflow state and repository
          context together. You can connect GitHub in a later phase.
        </p>
      </div>

      <Card className="mt-7 p-6 sm:p-8">
        <NewProjectForm organizations={user?.organizations ?? []} />
      </Card>
    </div>
  );
}
