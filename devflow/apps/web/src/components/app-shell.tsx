"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  Activity,
  ChevronRight,
  FolderKanban,
  GitPullRequest,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Sparkles,
  TestTube2,
  Workflow,
  X,
} from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";
import type { CurrentUser } from "@/lib/types";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
];

const roadmap = [
  { label: "Requirements", icon: ListChecks },
  { label: "Workflow", icon: Workflow },
  { label: "Executions", icon: Sparkles },
  { label: "Pull requests", icon: GitPullRequest },
  { label: "QA reports", icon: TestTube2 },
  { label: "Activity", icon: Activity },
];

export function AppShell({
  user,
  children,
}: {
  user: CurrentUser;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const organization = user.organizations[0];

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    router.push("/");
    router.refresh();
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo inverted />
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="grid h-8 w-8 place-items-center rounded-lg text-white/50 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {organization ? (
        <div className="mx-3 rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/30">
            Workspace
          </p>
          <p className="mt-1 truncate text-sm font-medium text-white/85">
            {organization.name}
          </p>
          <p className="mt-0.5 text-[11px] capitalize text-white/35">
            {organization.role.toLowerCase().replaceAll("_", " ")}
          </p>
        </div>
      ) : null}

      <nav className="mt-5 space-y-1 px-3">
        {navigation.map((item) => {
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] transition",
                active
                  ? "bg-white/10 text-white"
                  : "text-white/50 hover:bg-white/[0.06] hover:text-white/85",
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-7 px-3">
        <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/25">
          Lifecycle
        </p>
        <div className="mt-2 space-y-0.5">
          {roadmap.map((item) => (
            <div
              key={item.label}
              className="flex cursor-not-allowed items-center gap-3 rounded-lg px-3 py-2 text-[13px] text-white/30"
              title="Unlocks in a later phase"
            >
              <item.icon className="h-4 w-4" />
              <span className="flex-1">{item.label}</span>
              <span className="rounded bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/30">
                Soon
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-auto border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl px-2 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-violet/20 text-[13px] font-semibold text-[#b8afff]">
            {user.name.slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium text-white/85">
              {user.name}
            </p>
            <p className="truncate text-[11px] text-white/35">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={signOut}
            disabled={signingOut}
            className="grid h-8 w-8 place-items-center rounded-lg text-white/40 transition hover:bg-white/10 hover:text-white"
            aria-label="Sign out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {sidebar}
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-ink/60"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation overlay"
          />
          <aside className="absolute inset-y-0 left-0 w-72">{sidebar}</aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-ink/[0.07] bg-paper/85 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="grid h-9 w-9 place-items-center rounded-lg border border-ink/10 bg-white text-ink/60 lg:hidden"
            aria-label="Open navigation"
          >
            <Menu className="h-4 w-4" />
          </button>
          <div className="hidden items-center gap-1.5 text-[12px] text-ink/40 lg:flex">
            <span>Workspace</span>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="font-medium text-ink/70">
              {organization?.name ?? "DevFlow"}
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Phase 1 · Foundation
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
