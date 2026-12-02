"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { apiRequest, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Field, FormError, inputClass } from "@/components/form-field";
import type { OrganizationSummary, ProjectCard } from "@/lib/types";

export function NewProjectForm({
  organizations,
}: {
  organizations: OrganizationSummary[];
}) {
  const router = useRouter();
  const [organizationId, setOrganizationId] = useState(
    organizations[0]?.id ?? "",
  );
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const project = await apiRequest<ProjectCard>(
        `/organizations/${organizationId}/projects`,
        {
          method: "POST",
          body: JSON.stringify({
            name,
            description: description.trim() || undefined,
          }),
        },
      );
      router.push(`/projects/${project.id}`);
      router.refresh();
    } catch (cause) {
      setError(
        cause instanceof ApiClientError
          ? cause.message
          : "Unable to create the project right now.",
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <FormError message={error} />

      {organizations.length > 1 ? (
        <Field label="Workspace" htmlFor="organization">
          <select
            id="organization"
            className={inputClass}
            value={organizationId}
            onChange={(event) => setOrganizationId(event.target.value)}
          >
            {organizations.map((organization) => (
              <option key={organization.id} value={organization.id}>
                {organization.name}
              </option>
            ))}
          </select>
        </Field>
      ) : null}

      <Field label="Project name" htmlFor="project-name">
        <input
          id="project-name"
          className={inputClass}
          required
          minLength={2}
          maxLength={120}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Customer Portal"
        />
      </Field>

      <Field
        label="What are you building?"
        htmlFor="project-description"
        hint="Optional"
      >
        <textarea
          id="project-description"
          className={`${inputClass} min-h-28 resize-y py-3`}
          maxLength={2000}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          placeholder="A self-serve portal where customers manage billing, account settings and support requests."
        />
      </Field>

      <div className="rounded-xl border border-ink/[0.08] bg-white p-4">
        <p className="text-[12px] font-semibold text-ink/70">
          What happens next
        </p>
        <ol className="mt-2 space-y-1.5 text-[12px] leading-5 text-ink/45">
          <li>1. A ten-stage SDLC workflow is created for this project.</li>
          <li>2. Requirement Analysis starts at Stage 1.</li>
          <li>3. Every stage halts for human approval before it advances.</li>
        </ol>
      </div>

      <Button type="submit" className="w-full" disabled={loading || !organizationId}>
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating project
          </>
        ) : (
          <>
            Create project
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </Button>
    </form>
  );
}
