export function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={htmlFor} className="text-[13px] font-medium text-ink/75">
          {label}
        </label>
        {hint ? <span className="text-[11px] text-ink/35">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

export const inputClass =
  "focus-ring h-11 w-full rounded-xl border border-ink/12 bg-white px-3.5 text-sm placeholder:text-ink/30 transition focus:border-violet/50";

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] leading-5 text-red-700"
    >
      {message}
    </div>
  );
}
