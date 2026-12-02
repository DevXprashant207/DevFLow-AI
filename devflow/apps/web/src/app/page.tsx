import Link from "next/link";
import {
  ArrowRight,
  Check,
  GitPullRequest,
  Layers,
  ShieldCheck,
  Sparkles,
  TestTube2,
  Workflow as WorkflowIcon,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { Badge } from "@/components/ui/badge";
import { SDLC_STAGES } from "@devflow/workflow";

const features = [
  {
    icon: Sparkles,
    title: "Requirement intelligence",
    body: "Turn a raw PRD into structured functional requirements, acceptance criteria and missing-edge-case detection — with a human approval gate before anything moves.",
  },
  {
    icon: WorkflowIcon,
    title: "Gate-enforced workflow",
    body: "Every request moves through ten SDLC stages with deterministic transitions and approval checkpoints. No silent skips, no scope drift.",
  },
  {
    icon: Layers,
    title: "Architecture that holds",
    body: "Unified high-level design and scope-aware low-level contracts keep backend and frontend decisions in the same conversation.",
  },
  {
    icon: TestTube2,
    title: "Implementation you can review",
    body: "Approved tasks run in isolated workspaces, then surface as focused change sets with test evidence, not a wall of unreviewable diffs.",
  },
  {
    icon: GitPullRequest,
    title: "GitHub-native delivery",
    body: "Feature branches, commits and pull requests land in the repository your team already uses. Production branches stay protected.",
  },
  {
    icon: ShieldCheck,
    title: "Accountability stays human",
    body: "Requirements, plans and code changes require explicit approval. Automate the engineering workflow, not engineering judgement.",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-paper">
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="absolute inset-0 grid-bg opacity-70" aria-hidden />
        <div
          className="absolute -right-32 -top-32 h-[34rem] w-[34rem] rounded-full bg-violet/25 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute -left-40 top-64 h-96 w-96 rounded-full bg-lime/10 blur-3xl"
          aria-hidden
        />

        <div className="relative mx-auto max-w-7xl px-6">
          <header className="flex h-20 items-center justify-between">
            <Logo inverted />
            <nav className="hidden items-center gap-8 text-sm text-white/65 md:flex">
              <a href="#platform" className="transition hover:text-white">
                Platform
              </a>
              <a href="#workflow" className="transition hover:text-white">
                Workflow
              </a>
              <a href="#principles" className="transition hover:text-white">
                Principles
              </a>
            </nav>
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="hidden rounded-full px-4 py-2 text-sm text-white/75 transition hover:text-white sm:block"
              >
                Sign in
              </Link>
              <Link
                href="/register"
                className="focus-ring inline-flex h-10 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink transition hover:bg-[#d6ff84]"
              >
                Start building
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </header>

          <div className="grid items-center gap-16 pb-24 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:pb-32 lg:pt-20">
            <div>
              <Badge tone="lime" className="bg-white/10 text-lime">
                <span className="h-1.5 w-1.5 rounded-full bg-lime" />
                AI-powered SDLC automation
              </Badge>
              <h1 className="mt-6 max-w-2xl text-[42px] font-semibold leading-[1.04] tracking-[-0.035em] sm:text-6xl">
                From PRD to pull request.
                <span className="block text-white/45">Without losing the plot.</span>
              </h1>
              <p className="mt-6 max-w-xl text-[17px] leading-8 text-white/60">
                DevFlow AI turns product requirements into approved engineering
                plans, isolated implementations, tested code and reviewable
                pull requests — while your team keeps control of every critical
                decision.
              </p>
              <div className="mt-9 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="focus-ring inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 text-[15px] font-semibold text-ink transition hover:bg-white/90"
                >
                  Create your workspace
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/login"
                  className="focus-ring inline-flex h-12 items-center gap-2 rounded-full border border-white/15 px-6 text-[15px] font-medium text-white/80 transition hover:border-white/30 hover:text-white"
                >
                  Sign in to demo
                </Link>
              </div>
              <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-[13px] text-white/45">
                {[
                  "Human approval gates",
                  "Scope-aware design",
                  "GitHub-native delivery",
                ].map((item) => (
                  <span key={item} className="inline-flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-lime" />
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <WorkflowPreview />
          </div>
        </div>
      </section>

      <section id="platform" className="mx-auto max-w-7xl px-6 py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet">
            The platform
          </p>
          <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
            Six problems. One connected lifecycle.
          </h2>
          <p className="mt-4 text-[15px] leading-7 text-ink/55">
            Requirements live next to the plan. The plan lives next to the code.
            The code lives next to its test evidence. No hand-off loss between
            the tools your team already juggles.
          </p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="group rounded-2xl border border-ink/[0.08] bg-white p-6 shadow-card transition hover:-translate-y-0.5 hover:border-violet/25"
            >
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-violet/10 text-violet">
                <feature.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-[15px] font-semibold">{feature.title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink/55">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="workflow" className="border-y border-ink/[0.07] bg-white">
        <div className="mx-auto max-w-7xl px-6 py-24">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-violet">
                Locked workflow
              </p>
              <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
                Ten stages. Every gate visible.
              </h2>
              <p className="mt-4 text-[15px] leading-7 text-ink/55">
                Each stage produces a concrete artifact, ends in a human
                approval, and hands the next stage verified context. A verdict
                of changes-requested blocks downstream work.
              </p>
            </div>
            <Badge tone="violet" className="w-fit">
              Scope: backend · frontend · fullstack
            </Badge>
          </div>

          <ol className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {SDLC_STAGES.map((stage) => (
              <li
                key={stage.key}
                className="relative rounded-xl border border-ink/[0.08] bg-paper/70 p-4"
              >
                <span className="font-mono text-[11px] text-ink/35">
                  {String(stage.order).padStart(2, "0")}
                </span>
                <p className="mt-2 text-[13px] font-semibold leading-5">
                  {stage.name}
                </p>
                <p className="mt-1 text-[11px] uppercase tracking-wide text-ink/35">
                  {stage.requiresHumanApproval ? "Human gate" : "Automatic"}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="principles" className="mx-auto max-w-7xl px-6 py-24">
        <div className="grid gap-10 rounded-3xl bg-ink p-8 text-white sm:p-12 lg:grid-cols-[1fr_1.2fr] lg:p-16">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-lime">
              Guiding principle
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              Automate the workflow,
              <br />
              not accountability.
            </h2>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-white/55">
              AI prepares and executes work. Engineers approve requirements,
              plans and code. Production deployment is never autonomous in the
              MVP.
            </p>
            <Link
              href="/register"
              className="focus-ring mt-8 inline-flex h-11 items-center gap-2 rounded-full bg-lime px-5 text-sm font-semibold text-ink transition hover:bg-[#d6ff84]"
            >
              Start with your first project
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["Organization isolation", "Every project, task and execution is scoped to your workspace."],
              ["Least-privilege GitHub", "Agents work on feature branches and cannot push to production."],
              ["Isolated execution", "Coding runs happen in disposable sandboxes, never on your machine."],
              ["Full audit trail", "Approvals, agent runs and failures remain visible and reviewable."],
            ].map(([title, body]) => (
              <div
                key={title}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
              >
                <h3 className="text-sm font-semibold">{title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-white/50">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-ink/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-8 text-[13px] text-ink/45 sm:flex-row">
          <Logo />
          <p>Built for startup engineering teams. Human approval by design.</p>
          <p>© {new Date().getFullYear()} DevFlow AI</p>
        </div>
      </footer>
    </main>
  );
}

function WorkflowPreview() {
  const preview = SDLC_STAGES.slice(0, 5);
  return (
    <div className="relative">
      <div
        className="absolute inset-x-10 -bottom-6 h-24 rounded-full bg-violet/25 blur-3xl"
        aria-hidden
      />
      <div className="relative rounded-2xl border border-white/12 bg-[#1b1d24]/90 p-5 shadow-2xl backdrop-blur">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-white/35">
              Customer Portal
            </p>
            <p className="mt-1 text-sm font-medium">Authentication system</p>
          </div>
          <Badge tone="lime" className="bg-lime/15 text-lime">
            Running
          </Badge>
        </div>

        <div className="mt-4 space-y-2.5">
          {preview.map((stage, index) => {
            const complete = index < 2;
            const active = index === 2;
            return (
              <div
                key={stage.key}
                className={
                  active
                    ? "flex items-center gap-3 rounded-xl border border-violet/40 bg-violet/10 p-3"
                    : "flex items-center gap-3 rounded-xl border border-transparent p-3"
                }
              >
                <span
                  className={
                    complete
                      ? "grid h-7 w-7 shrink-0 place-items-center rounded-full bg-lime text-ink"
                      : active
                        ? "grid h-7 w-7 shrink-0 place-items-center rounded-full border border-violet/60 text-violet"
                        : "grid h-7 w-7 shrink-0 place-items-center rounded-full border border-white/15 text-white/30"
                  }
                >
                  {complete ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <span className="font-mono text-[10px]">
                      {String(stage.order).padStart(2, "0")}
                    </span>
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={
                      complete || active
                        ? "truncate text-[13px] font-medium text-white/85"
                        : "truncate text-[13px] text-white/35"
                    }
                  >
                    {stage.name}
                  </p>
                  {active ? (
                    <p className="mt-0.5 text-[11px] text-violet">
                      Awaiting your approval
                    </p>
                  ) : null}
                </div>
                {active ? (
                  <span className="rounded-md bg-violet px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Review
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex items-center justify-between rounded-xl bg-white/[0.04] px-4 py-3 text-[11px] text-white/40">
          <span>{preview.length} of 10 stages</span>
          <span className="text-white/60">2 approvals recorded</span>
        </div>
      </div>
    </div>
  );
}
