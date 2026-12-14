import Link from "next/link";

export default function EmailConfirmedPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 bg-background px-6 py-10 text-foreground">
      <div className="text-3xl font-bold tracking-tight">Illit Services</div>

      <section className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        <div
          className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-accent-soft text-accent"
          aria-hidden="true"
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 className="mt-6 text-2xl font-bold">Email confirmed</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Your account is ready. Log in to register your devices, follow your repairs and chat with
          your engineer.
        </p>

        <Link
          href="/"
          className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-lg bg-accent text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Log in
        </Link>
      </section>
    </main>
  );
}