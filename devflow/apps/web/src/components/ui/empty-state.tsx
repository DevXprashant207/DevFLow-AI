import type { ReactNode } from "react";

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink/15 bg-white/60 px-6 py-14 text-center">
      {icon ? (
        <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-ink/[0.05] text-ink/60">
          {icon}
        </div>
      ) : null}
      <h3 className="text-sm font-semibold">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-ink/55">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
