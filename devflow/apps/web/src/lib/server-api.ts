import { cookies } from "next/headers";
import type { CurrentUser } from "./types";

const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

interface ApiEnvelope<T> {
  data?: T;
  error?: { code: string; message: string };
}

async function serverRequest<T>(path: string): Promise<T | null> {
  const cookieStore = await cookies();
  try {
    const response = await fetch(`${API_INTERNAL_URL}/v1${path}`, {
      headers: { cookie: cookieStore.toString() },
      cache: "no-store",
    });
    if (!response.ok) return null;
    const body = (await response.json()) as ApiEnvelope<T>;
    return body.data ?? null;
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const data = await serverRequest<{ user: CurrentUser }>("/auth/me");
  return data?.user ?? null;
}

export async function getDashboard() {
  return serverRequest<import("./types").DashboardData>("/dashboard");
}

export async function getProject(projectId: string) {
  return serverRequest<import("./types").ProjectDetail>(`/projects/${projectId}`);
}

export async function getRequirementsWorkspace(projectId: string) {
  return serverRequest<import("./types").RequirementsWorkspace>(
    `/projects/${projectId}/requirements`,
  );
}

export async function getProjects(organizationId: string) {
  return serverRequest<import("./types").ProjectCard[]>(
    `/organizations/${organizationId}/projects`,
  );
}

export async function getOrganizations() {
  return serverRequest<import("./types").OrganizationSummary[]>("/organizations");
}
