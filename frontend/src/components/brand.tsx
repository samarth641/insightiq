import { cn } from "@/lib/utils";

export function Logo({ className, showText = true }: { className?: string; showText?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-sky-400 to-indigo-600 shadow-[0_0_20px_-4px_hsl(var(--primary))]">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-white" fill="none">
          <path
            d="M3 17l4-5 3 3 5-7 3 4"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="19" cy="6" r="2" fill="currentColor" />
        </svg>
      </div>
      {showText && (
        <div className="leading-none">
          <p className="text-sm font-bold tracking-tight">
            Insight<span className="text-primary">IQ</span>
          </p>
          <p className="text-[10px] text-muted-foreground">Credit Intelligence</p>
        </div>
      )}
    </div>
  );
}
