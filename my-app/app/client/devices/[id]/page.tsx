import Link from "next/link";
import { notFound } from "next/navigation";
import StatusBadge from "@/components/StatusBadge";
import ProgressStepper from "@/components/ProgressStepper";
import CostRequestCard from "@/components/CostRequestCard";
import { getDevice } from "@/lib/repairs";

// In Next.js 15+, params is a Promise. In Next.js 14 it is a plain object (remove `await` and `Promise<>`).
export default async function DevicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; // the [id] part of the URL, e.g. "1042"
  const device = getDevice(id);
  if (!device) notFound(); // shows the 404 page

  return (
    <main className="mx-auto max-w-2xl px-6 py-8">
      <Link href="/client/devices" className="text-sm font-semibold text-accent hover:underline">
        Back to my devices
      </Link>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <div className="text-sm text-muted">Repair #{device.id}</div>
          <h1 className="text-2xl font-bold">{device.name}</h1>
          <p className="text-sm text-muted">{device.problem}</p>
        </div>
        <StatusBadge status={device.status} />
      </div>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-5">
        <ProgressStepper status={device.status} />
        <p className="mt-4 text-sm text-muted">
          Engineer: {device.engineer}. Estimated: {device.estimatedReady}.
        </p>
      </section>

      {device.costRequest && (
        <div className="mt-4">
          <CostRequestCard {...device.costRequest} />
        </div>
      )}

      <section className="mt-8">
        <h2 className="font-semibold">Activity</h2>
        <ul className="mt-2 divide-y divide-border">
          {device.activity.map((a) => (
            <li key={a.time + a.text} className="py-3 text-sm">
              <div>{a.text}</div>
              <div className="text-muted">{a.time}</div>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
