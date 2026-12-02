export const ORG_ROLES = [
  "OWNER",
  "ADMIN",
  "ENGINEERING_LEAD",
  "DEVELOPER",
  "QA",
] as const;

export type OrgRole = (typeof ORG_ROLES)[number];

export const ROLE_RANK: Record<OrgRole, number> = {
  OWNER: 50,
  ADMIN: 40,
  ENGINEERING_LEAD: 30,
  DEVELOPER: 20,
  QA: 10,
};

export function hasAtLeastRole(role: OrgRole, minimum: OrgRole): boolean {
  return ROLE_RANK[role] >= ROLE_RANK[minimum];
}

export function canManageOrganization(role: OrgRole): boolean {
  return hasAtLeastRole(role, "ADMIN");
}

export function canManageProjects(role: OrgRole): boolean {
  return hasAtLeastRole(role, "ENGINEERING_LEAD");
}

export function canApproveRequirements(role: OrgRole): boolean {
  return hasAtLeastRole(role, "ENGINEERING_LEAD");
}

export function canApproveCode(role: OrgRole): boolean {
  return hasAtLeastRole(role, "DEVELOPER");
}
