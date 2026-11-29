"use client";

import { useState } from "react";

export default function CostRequestCard({
  description,
  amount,
}: {
  description: string;
  amount: number;
}) {
  const [answer, setAnswer] = useState<"approved" | "declined" | null>(null);

  return (
    <div className="rounded-2xl border border-accent/40 bg-accent-soft p-4">
      <div className="text-sm font-semibold">Extra cost request</div>
      <p className="mt-1 text-sm">
        {description} <b>+ {amount} RON</b>
      </p>

      {answer ? (
        <p className="mt-3 text-sm font-semibold">
          {answer === "approved" ? "You approved this cost." : "You declined this cost."}
        </p>
      ) : (
        <div className="mt-3 flex gap-3">
          <button
            type="button"
            onClick={() => setAnswer("approved")} // TODO: send the answer to your backend
            className="h-11 flex-1 rounded-lg bg-accent text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => setAnswer("declined")}
            className="h-11 flex-1 rounded-lg border border-border bg-surface text-sm font-semibold transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            Decline
          </button>
        </div>
      )}
    </div>
  );
}
