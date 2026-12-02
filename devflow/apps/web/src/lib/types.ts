export interface OrganizationSummary {
  id: string;
  name: string;
  slug: string;
  role: string;
  memberCount?: number;
  projectCount?: number;
  createdAt?: string;
}

export interface CurrentUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  createdAt: string;
  organizations: OrganizationSummary[];
}

export interface ProjectCard {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  createdAt?: string;
  requirementCount: number;
  taskCount: number;
  workflow: {
    id: string;
    scope: string;
    status: string;
    currentStageKey: string | null;
    currentStageName?: string | null;
    totalStages: number;
  } | null;
}

export interface WorkflowStage {
  key: string;
  order: number;
  name: string;
  shortName: string;
  description: string;
  skill: string;
  artifacts: string[];
  requiresHumanApproval: boolean;
  minimumApproverRole: string;
  status: string;
  approvedAt: string | null;
  approvedById: string | null;
  comment: string | null;
  startedAt: string | null;
  completedAt: string | null;
}

export interface Workflow {
  id: string;
  projectId: string;
  scope: string;
  status: string;
  currentStageKey: string | null;
  startedAt: string | null;
  completedAt: string | null;
  progress: number;
  stages: WorkflowStage[];
}

export interface ProjectDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  organization: { id: string; name: string; slug: string };
  createdBy: { id: string; name: string; email: string };
  repository: {
    id: string;
    fullName: string;
    defaultBranch: string;
    provider: string;
  } | null;
  counts: {
    requirements: number;
    epics: number;
    tasks: number;
    pullRequests: number;
    documents: number;
  };
  workflow: Workflow | null;
  requirementsReadiness: RequirementReadiness;
}

export interface RequirementDocument {
  id: string;
  projectId: string;
  name: string;
  kind: "PRD_SOURCE" | "REQUIREMENTS" | "TRACEABILITY" | "PRD_REVIEW" | "OTHER";
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  updatedAt: string;
  preview: string | null;
  content?: string | null;
}

export interface RequirementItem {
  id: string;
  projectId: string;
  sourceDocumentId: string | null;
  key: string;
  title: string;
  description: string;
  type: "FUNCTIONAL" | "NON_FUNCTIONAL";
  priority: "MUST" | "SHOULD" | "COULD" | "WONT";
  status: "DRAFT" | "APPROVED" | "REJECTED";
  acceptanceCriteria: string[];
  sourceLine: number | null;
  inferredCriteria: boolean;
  reviewComment: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface RequirementReadiness {
  stage1Ready: boolean;
  stage2Ready: boolean;
  editable: boolean;
  counts: {
    total: number;
    approved: number;
    draft: number;
    rejected: number;
  };
  artifacts: {
    sourcePrd: boolean;
    requirementsDoc: boolean;
    traceabilityDoc: boolean;
    prdReviewDoc: boolean;
  };
  blockers: string[];
  stage2Blockers: string[];
  stages: {
    REQUIREMENT_ANALYSIS: string;
    PRD_REVIEW: string;
  };
  canExtract: boolean;
}

export interface ExtractionIssue {
  severity: "warning" | "info";
  code: string;
  message: string;
  suggestion: string;
}

export interface ExtractionSummary {
  total: number;
  functional: number;
  nonFunctional: number;
  must: number;
  should: number;
  could: number;
  inferredCriteria: number;
  issueCount: number;
}

export interface RequirementsWorkspace {
  documents: RequirementDocument[];
  requirements: RequirementItem[];
  readiness: RequirementReadiness;
  insights: {
    summary: ExtractionSummary;
    issues: ExtractionIssue[];
  } | null;
}

export interface ActivityItem {
  id: string;
  type: string;
  message: string;
  createdAt: string;
  actor: { id: string; name: string } | null;
  project: { id: string; name: string };
}

export interface DashboardData {
  metrics: {
    activeProjects: number;
    totalProjects: number;
    pendingApprovals: number;
    runningAgentRuns: number;
    completedTasks: number;
    failedExecutions: number;
    openPullRequests: number;
  };
  organizations: Array<{ id: string; name: string }>;
  recentActivity: ActivityItem[];
  projects: ProjectCard[];
}
