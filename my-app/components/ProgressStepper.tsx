import { STEPS, type Status } from "@/lib/repairs";

export default function ProgressStepper({ status }: { status: Status }) {
  const current = STEPS.findIndex((s) => s.key === status);

  return (
    <div>
      <ol className="flex items-center" aria-label="Repair progress">
        {STEPS.map((step, i) => (
          <li key={step.key} className="flex flex-1 items-center last:flex-none">
            <span
              className={
                "h-3.5 w-3.5 shrink-0 rounded-full " +
                (i < current
                  ? "bg-accent"
                  : i === current
                  ? "border-4 border-accent bg-surface"
                  : "bg-border")
              }
              aria-current={i === current ? "step" : undefined}
            >
              <span className="sr-only">{step.label}</span>
            </span>
            {i < STEPS.length - 1 && (
              <span className={"mx-1 h-0.5 flex-1 " + (i < current ? "bg-accent" : "bg-border")} />
            )}
          </li>
        ))}
      </ol>
      <div className="mt-2 flex justify-between text-[11px] text-muted sm:text-xs">
        {STEPS.map((step, i) => (
          <span key={step.key} className={i === current ? "font-semibold text-foreground" : ""}>
            {step.short}
          </span>
        ))}
      </div>
    </div>
  );
}
