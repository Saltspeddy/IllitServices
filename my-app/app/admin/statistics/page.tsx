"use client";

import { useEffect, useState } from "react";
import StatCard from "@/components/stats/StatCard";
import MonthlyBarChart from "@/components/stats/MonthlyBarChart";
import RankedBars from "@/components/stats/RankedBars";
import EngineerTable from "@/components/stats/EngineerTable";
import AddEngineerDialog from "@/components/admin/AddEngineerDialog";
import { setUserRole } from "@/lib/admin";
import { getStatistics, type Statistics } from "@/lib/statistics";
import { formatDays, formatRON } from "@/lib/format";
import { errorMessage } from "@/lib/errors";

const MONTHS = 6; // how many months the page covers

export default function StatisticsPage() {
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0); // +1 = load everything again (Retry button)

  // Load the numbers when the page opens, and again after Retry.
  useEffect(() => {
    let cancelled = false; // becomes true if the page closes before the answer arrives

    getStatistics(MONTHS)
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => {
        if (!cancelled) setError(errorMessage(err, "Could not load the statistics."));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function handleRetry() {
    setError(null);
    setLoading(true);
    setReloadKey((k) => k + 1);
  }

  // Load the numbers again after the engineers changed. The page stays visible meanwhile,
  // and the new numbers replace the old ones when they arrive.
  function reload() {
    setReloadKey((k) => k + 1);
  }

  // The Remove button of the engineer table. If the database refuses (for example because the engineer
  // still has active devices), setUserRole throws and the table shows the database's message.
  async function handleRemoveEngineer(engineerId: string) {
    await setUserRole(engineerId, "client");
    reload();
  }

  return (
    <div className="bg-soft-waves min-h-screen">
      <div className="relative">
        <main className="px-7 py-6">
          <h1 className="text-2xl font-bold">Statistics</h1>
          <p className="mt-0.5 text-sm text-muted">Last {MONTHS} months</p>

          {loading && (
            <p role="status" className="mt-5 text-sm text-muted">
              Loading statistics...
            </p>
          )}

          {error && (
            <div className="mt-5" role="alert">
              <p className="text-sm text-red-600">{error}</p>
              <button
                type="button"
                onClick={handleRetry}
                className="mt-3 h-11 rounded-lg bg-accent px-4 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          {stats && !loading && !error && (
            <>
              {/* Four numbers at the top: they stack on a phone */}
              <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Repairs this month" value={String(stats.repairs_this_month)} />
                <StatCard label="Average repair time" value={formatDays(stats.avg_repair_days)} />
                <StatCard label="Revenue this month" value={formatRON(stats.revenue_this_month)} />
                <StatCard label="Low-stock items" value={String(stats.low_stock_items)} />
              </div>

              <div className="mt-3.5 grid gap-3.5 lg:grid-cols-[2fr_1fr]">
                <MonthlyBarChart title="Repairs per month" data={stats.monthly} />
                <RankedBars title="Most common devices" items={stats.by_category} />
              </div>

              <div className="mt-3.5 grid gap-3.5 lg:grid-cols-[1fr_2fr]">
                <RankedBars title="Most common failures" items={stats.by_issue} />
                <EngineerTable
                  title="Engineer activity"
                  engineers={stats.engineers}
                  action={<AddEngineerDialog onChanged={reload} />}
                  onRemove={handleRemoveEngineer}
                />
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}
