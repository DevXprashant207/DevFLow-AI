export type RequirementType = "FUNCTIONAL" | "NON_FUNCTIONAL";
export type RequirementPriority = "MUST" | "SHOULD" | "COULD";

export interface ExtractedRequirement {
  key: string;
  title: string;
  description: string;
  type: RequirementType;
  priority: RequirementPriority;
  acceptanceCriteria: string[];
  sourceLine: number;
  inferredCriteria: boolean;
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

export interface ExtractionResult {
  sourceTitle: string;
  requirements: ExtractedRequirement[];
  issues: ExtractionIssue[];
  summary: ExtractionSummary;
}

interface Draft {
  text: string;
  indent: number;
  line: number;
  children: string[];
  section: string;
}

const VAGUE_TERMS: Array<{ pattern: RegExp; label: string; suggestion: string }> = [
  {
    pattern: /\b(fast|quick|quickly|slow|responsive)\b/i,
    label: "speed",
    suggestion: "State a measurable threshold, for example 'under 500ms at p95'.",
  },
  {
    pattern: /\b(easy|easy to use|user-friendly|intuitive|seamless)\b/i,
    label: "usability",
    suggestion: "Describe the observable behaviour or a concrete user action instead.",
  },
  {
    pattern: /\b(robust|scalable|modern|flexible|better|good)\b/i,
    label: "quality",
    suggestion: "Replace with a testable constraint or a specific capability.",
  },
  {
    pattern: /\b(several|some|etc\.?|and so on|as needed|where appropriate)\b/i,
    label: "open-ended scope",
    suggestion: "Enumerate the items or define the rule that decides them.",
  },
  {
    pattern: /\b(TBD|TODO|FIXME|to be decided)\b/i,
    label: "unresolved decision",
    suggestion: "Resolve the open decision before approving the requirement set.",
  },
];

const NON_FUNCTIONAL_HINTS =
  /non[- ]?functional|\bnfr\b|performance|security|secure|availability|uptime|latency|throughput|accessib|compliance|privacy|encrypt|audit|scalab|reliab|backup|retention/i;
const CRITERION_HINT = /\b(given|when|then|accept|criterion|verify|expect|assert)\b/i;
const MODAL_HINT = /\b(must|shall|should|needs to|is required to|has to)\b/i;
const OPTIONAL_HINT = /\b(could|optional|nice to have|may)\b/i;

function sourceTitleOf(lines: string[]): string {
  const heading = lines
    .map((line) => line.match(/^\s*#{1,6}\s+(.+?)\s*#*\s*$/))
    .find((match) => match !== null);
  return (heading?.[1] ?? "Imported PRD").trim();
}

function titleOf(text: string): string {
  const cleaned = text
    .replace(/^(?:FR|NFR|BR)-\d+\s*[:.]?\s*/i, "")
    .replace(/^\[[^\]]+\]\s*/, "")
    .trim();
  const firstSentence = cleaned.split(/(?<=[.!?])\s+/)[0] ?? cleaned;
  const trimmed = firstSentence.replace(/[:;,.\s]+$/, "").trim();
  return trimmed.length > 90 ? `${trimmed.slice(0, 87).trimEnd()}…` : trimmed;
}

function inferType(text: string, section: string): RequirementType {
  return NON_FUNCTIONAL_HINTS.test(`${section} ${text}`)
    ? "NON_FUNCTIONAL"
    : "FUNCTIONAL";
}

function inferPriority(text: string): RequirementPriority {
  if (OPTIONAL_HINT.test(text) && !/\bmust\b|\bshall\b|\brequired\b/i.test(text)) {
    return "COULD";
  }
  if (/\b(should|ought to|expected to)\b/i.test(text)) return "SHOULD";
  return "MUST";
}

function deriveCriteria(requirement: {
  title: string;
  description: string;
  type: RequirementType;
}): string[] {
  if (/given[\s\S]*when[\s\S]*then/i.test(requirement.description)) {
    return [requirement.description];
  }
  if (requirement.type === "NON_FUNCTIONAL") {
    return [
      `A measurable threshold for "${requirement.title}" is defined and met under representative load.`,
      `A breach of the threshold is visible in logs or monitoring output.`,
    ];
  }
  return [
    `The main success path for "${requirement.title}" is observable and matches the stated behaviour.`,
    `Invalid or missing input produces a clear error without leaving partial state.`,
  ];
}

function buildIssues(
  fullText: string,
  requirements: ExtractedRequirement[],
): ExtractionIssue[] {
  const issues: ExtractionIssue[] = [];

  for (const term of VAGUE_TERMS) {
    if (term.pattern.test(fullText)) {
      issues.push({
        severity: "warning",
        code: `VAGUE_${term.label.toUpperCase().replace(/[^A-Z]/g, "_")}`,
        message: `The PRD uses open-ended language around ${term.label}.`,
        suggestion: term.suggestion,
      });
    }
  }

  if (!/non[- ]?functional|performance|security|availability/i.test(fullText)) {
    issues.push({
      severity: "info",
      code: "MISSING_NFR",
      message: "No non-functional requirements section was detected.",
      suggestion:
        "Add expectations for security, performance and availability where relevant.",
    });
  }

  if (
    /\b(api|endpoint|service|dashboard)\b/i.test(fullText) &&
    !/\b(auth|login|token|permission|role|access control)\b/i.test(fullText)
  ) {
    issues.push({
      severity: "warning",
      code: "MISSING_AUTH",
      message: "The PRD describes product surfaces without mentioning access control.",
      suggestion: "State who can use each surface and how access is enforced.",
    });
  }

  if (!/\b(error|fail|invalid|edge case|empty state)\b/i.test(fullText)) {
    issues.push({
      severity: "warning",
      code: "MISSING_ERROR_HANDLING",
      message: "No error or edge-case behaviour was described.",
      suggestion: "Add failure states, validation rules and empty-state expectations.",
    });
  }

  const inferred = requirements.filter((item) => item.inferredCriteria);
  if (inferred.length > 0) {
    issues.push({
      severity: "info",
      code: "INFERRED_AC",
      message: `${inferred.length} requirement${
        inferred.length === 1 ? "" : "s"
      } have inferred acceptance criteria: ${inferred
        .slice(0, 5)
        .map((item) => item.key)
        .join(", ")}${inferred.length > 5 ? "…" : ""}.`,
      suggestion: "Review and tighten these criteria before approving the PRD.",
    });
  }

  if (requirements.length === 0) {
    issues.push({
      severity: "warning",
      code: "NO_REQUIREMENTS",
      message: "No requirement statements were found in this document.",
      suggestion:
        "Use bullet points or sentences with 'must', 'should' or 'shall'.",
    });
  }

  return issues;
}

/**
 * Extracts a structured, reviewable requirement set from a PRD.
 *
 * This is a deterministic local extractor so the product works without an
 * inference provider. It is deliberately conservative: ambiguous language is
 * surfaced as an issue instead of being silently resolved. A hosted model can
 * be plugged in behind this same interface in a later phase.
 */
export function extractRequirements(markdown: string): ExtractionResult {
  const normalized = markdown.replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const drafts: Draft[] = [];

  let section = "";
  let inFence = false;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";

    if (line.trim().startsWith("```")) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    const heading = line.match(/^\s*#{1,6}\s+(.+?)\s*#*\s*$/);
    if (heading) {
      section = (heading[1] ?? "").toLowerCase();
      continue;
    }

    const plainHeading = line.match(/^\s*([A-Z][A-Za-z /&-]{2,60}):\s*$/);
    if (plainHeading) {
      section = (plainHeading[1] ?? "").toLowerCase();
      continue;
    }

    let text: string | undefined;
    let indent = 0;

    const bullet = line.match(/^(\s*)(?:[-*•]|\d+[.)])\s+(.+)$/);
    if (bullet) {
      indent = (bullet[1] ?? "").replace(/\t/g, "  ").length;
      text = (bullet[2] ?? "").trim();
    } else {
      const labeled = line.match(/^\s*((?:FR|NFR|BR)-\d+)\s*[:.]?\s+(.+)$/i);
      if (labeled) {
        text = (labeled[2] ?? "").trim();
      } else if (
        MODAL_HINT.test(line) &&
        line.trim().length >= 20 &&
        !line.trim().startsWith("|")
      ) {
        text = line.trim();
      }
    }

    if (!text || text.length < 8) continue;

    const parent = [...drafts].reverse().find((draft) => draft.indent < indent);
    if (parent && indent > parent.indent) {
      parent.children.push(text.replace(/^(?:AC|criterion)\s*[:.-]\s*/i, ""));
      continue;
    }

    if (CRITERION_HINT.test(text) && drafts.length > 0) {
      drafts[drafts.length - 1]!.children.push(text);
      continue;
    }

    drafts.push({ text, indent, line: index + 1, children: [], section });
  }

  const requirements: ExtractedRequirement[] = [];
  const counters = { FUNCTIONAL: 0, NON_FUNCTIONAL: 0 };
  const seenTitles = new Set<string>();

  for (const draft of drafts) {
    const title = titleOf(draft.text);
    if (title.length < 4) continue;

    const identity = title.toLowerCase();
    if (seenTitles.has(identity)) continue;
    seenTitles.add(identity);

    const type = inferType(draft.text, draft.section);
    counters[type] += 1;
    const key = `${type === "NON_FUNCTIONAL" ? "NFR" : "FR"}-${String(
      counters[type],
    ).padStart(3, "0")}`;

    const acceptanceCriteria = draft.children
      .map((child) => child.replace(/[:;.]\s*$/, "").trim())
      .filter((child) => child.length > 3);
    const inferredCriteria = acceptanceCriteria.length === 0;

    requirements.push({
      key,
      title,
      description: draft.text.replace(/^(?:FR|NFR|BR)-\d+\s*[:.]?\s*/i, "").trim(),
      type,
      priority: inferPriority(draft.text),
      acceptanceCriteria: inferredCriteria
        ? deriveCriteria({ title, description: draft.text, type })
        : acceptanceCriteria,
      sourceLine: draft.line,
      inferredCriteria,
    });
  }

  const issues = buildIssues(normalized, requirements);
  const summary: ExtractionSummary = {
    total: requirements.length,
    functional: requirements.filter((item) => item.type === "FUNCTIONAL").length,
    nonFunctional: requirements.filter((item) => item.type === "NON_FUNCTIONAL")
      .length,
    must: requirements.filter((item) => item.priority === "MUST").length,
    should: requirements.filter((item) => item.priority === "SHOULD").length,
    could: requirements.filter((item) => item.priority === "COULD").length,
    inferredCriteria: requirements.filter((item) => item.inferredCriteria).length,
    issueCount: issues.length,
  };

  return { sourceTitle: sourceTitleOf(lines), requirements, issues, summary };
}
