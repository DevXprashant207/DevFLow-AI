import Link from "next/link";
import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { Logo } from "@/components/ui/logo";

export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer: ReactNode;
}) {
  return (
    <main className="grid min-h-screen bg-paper lg:grid-cols-[0.95fr_1.05fr]">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 grid-bg opacity-60" aria-hidden />
        <div
          className="absolute -bottom-40 -left-32 h-[30rem] w-[30rem] rounded-full bg-violet/25 blur-3xl"
          aria-hidden
        />
        <div className="relative">
          <Logo inverted />
        </div>
        <div className="relative max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-lime">
            Engineering, connected
          </p>
          <h1 className="mt-5 text-4xl font-semibold leading-[1.08] tracking-[-0.03em]">
            Your requirements deserve a straight line to production.
          </h1>
          <p className="mt-5 text-[15px] leading-7 text-white/55">
            One workspace for requirements, planning, implementation, review and
            QA — with human approval at every gate that matters.
          </p>
          <ul className="mt-8 space-y-3 text-sm text-white/65">
            {[
              "Ten-stage, gate-enforced SDLC",
              "Scope-aware architecture and implementation",
              "Reviewable pull requests, never surprise merges",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-lime/15 text-lime">
                  <Check className="h-3 w-3" />
                </span>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/30">
          Automate the engineering workflow, not engineering accountability.
        </p>
      </aside>

      <section className="flex min-h-screen flex-col px-6 py-8 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <div className="lg:hidden">
            <Logo />
          </div>
          <Link
            href="/"
            className="text-[13px] text-ink/50 transition hover:text-ink"
          >
            Back to home
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className="w-full max-w-[400px]">
            <h2 className="text-[28px] font-semibold tracking-[-0.03em]">
              {title}
            </h2>
            <p className="mt-2 text-sm leading-6 text-ink/50">{subtitle}</p>
            <div className="mt-8">{children}</div>
            <div className="mt-6 text-center text-[13px] text-ink/50">
              {footer}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
