import type { ReactNode } from "react";
import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";

export type Detail = { label: string; value: string };
export type SummaryItem = { label: string; value: string; href: string };

type AccountViewProps = {
  name: string;
  roleLabel: string; // "Client" or "Engineer"
  details: Detail[];
  summaryTitle: string;
  summary: SummaryItem[];
  editAction?: ReactNode; // the "Edit details" button (it opens its own pop-up)
  notices?: string[]; // short messages shown under the title, for example "Details saved"
};

const card = "rounded-2xl border border-border bg-surface p-4";

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

export default function AccountView({
  name,
  roleLabel,
  details,
  summaryTitle,
  summary,
  editAction,
  notices = [],
}: AccountViewProps) {
  return (
    <div className="bg-soft-waves relative h-dvh overflow-hidden">
    <main className="relative h-full overflow-y-auto px-7 py-6 mx-auto max-w-3xl">
      <h1 className="text-2xl font-bold">Account</h1>

      {/* What just happened, for example after saving the details */}
      {notices.length > 0 && (
        <div role="status" className="mt-3 flex flex-col gap-1 rounded-xl border border-accent bg-accent-soft p-3 text-sm font-medium">
          {notices.map((message) => (
            <p key={message}>{message}</p>
          ))}
        </div>
      )}

      {/* Who is logged in */}
      <section className={card + " mt-5 flex items-center gap-4"} aria-label="Profile">
        <div
          aria-hidden="true"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-base font-bold"
        >
          {initials(name)}
        </div>
        <div>
          <div className="text-base font-bold">{name}</div>
          <span className="mt-0.5 inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-semibold">
            {roleLabel}
          </span>
        </div>
      </section>

      {/* Personal details */}
      <section className={card + " mt-3.5"} aria-labelledby="details-title">
        <div className="flex items-center justify-between gap-3">
          <h2 id="details-title" className="text-base font-bold">Personal details</h2>
          {editAction}
        </div>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {details.map((d) => (
            <div key={d.label}>
              <dt className="text-xs text-muted">{d.label}</dt>
              <dd className="mt-0.5 text-sm font-medium">{d.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Quick summary with links */}
      {summary.length > 0 && (
        <section className="mt-3.5" aria-labelledby="summary-title">
          <h2 id="summary-title" className="text-base font-bold">{summaryTitle}</h2>
          <ul className="mt-3 grid gap-3.5 sm:grid-cols-2">
            {summary.map((s) => (
              <li key={s.label}>
                <Link
                  href={s.href}
                  className={card + " block transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"}
                >
                  <div className="text-xs text-muted">{s.label}</div>
                  <div className="mt-0.5 text-xl font-bold">{s.value}</div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Sign out */}
      <section className={card + " mt-3.5 flex flex-wrap items-center justify-between gap-4"} aria-labelledby="signout-title">
        <div>
          <h2 id="signout-title" className="text-base font-bold">Sign out</h2>
          <p className="mt-0.5 text-sm text-muted">End your session on this device.</p>
        </div>
        {/* TODO (functionality): replace this button with the project's <SignOutButton /> component */}
        <div className="mt-auto pt-4">
                  <SignOutButton />
                </div>
      </section>
    </main>
    </div>
  );
}