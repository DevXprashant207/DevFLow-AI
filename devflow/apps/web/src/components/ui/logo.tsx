import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <Link
      href="/"
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="DevFlow AI home"
    >
      <span
        className={cn(
          "grid h-8 w-8 place-items-center rounded-[10px]",
          inverted ? "bg-lime text-ink" : "bg-ink text-lime",
        )}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" aria-hidden>
          <path
            d="M5 6.5h6.5a5 5 0 0 1 0 10H5"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M9 11h7"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span
        className={cn(
          "text-[15px] font-semibold tracking-tight",
          inverted ? "text-white" : "text-ink",
        )}
      >
        DevFlow <span className="text-violet">AI</span>
      </span>
    </Link>
  );
}
