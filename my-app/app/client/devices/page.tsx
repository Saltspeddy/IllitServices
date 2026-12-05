import Link from "next/link";
import StatusBadge from "@/components/StatusBadge";
import { DEVICES } from "@/lib/repairs";

export default function DevicesPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">My devices</h1>
        {/* /devices/new is the next page to build: register a device + schedule */}
        <Link
          href="/client/devices/new"
          className="inline-flex h-11 items-center rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
        >
          Register new device
        </Link>
      </div>

      <ul className="mt-6 flex flex-col gap-3">
        {DEVICES.map((d) => (
          <li key={d.id}>
            <Link
              href={`/client/devices/${d.id}`}
              className="block rounded-2xl border border-border bg-surface p-4 transition-colors hover:border-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold">{d.name}</div>
                  <div className="text-sm text-muted">{d.problem}</div>
                </div>
                <StatusBadge status={d.status} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 text-xs text-muted">
                <span>Engineer: {d.engineer}</span>
                <span>Estimated: {d.estimatedReady}</span>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
