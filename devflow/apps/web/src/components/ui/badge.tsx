import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "success" | "warning" | "danger" | "violet" | "lime";

const tones: Record<Tone, string> = {
  neutral: "bg-ink/[0.06] text-ink/70",
  success: "bg-emerald-50 text-emerald-700",
  warning: "bg-amber-50 text-amber-700",
  danger: "bg-red-50 text-red-700",
  violet: "bg-violet/10 text-violet",
  lime: "bg-lime/40 text-ink",
};

export function Badge({
  tone = "neutral",
  className,
  ...props
}: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

export function statusTone(status: string): Tone {
  switch (status) {
    case "COMPLETED":
    case "APPROVED":
    case "ACTIVE":
    case "SUCCEEDED":
      return "success";
    case "RUNNING":
    case "IN_PROGRESS":
    case "OPEN":
      return "violet";
    case "WAITING_FOR_APPROVAL":
    case "CHANGES_REQUESTED":
      return "warning";
    case "FAILED":
    case "CANCELLED":
    case "ARCHIVED":
      return "danger";
    default:
      return "neutral";
  }
}
