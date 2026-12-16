"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getDevices } from "@/lib/devices";
import AccountView, { type Detail, type SummaryItem } from "@/components/AccountView";

type Role = "client" | "staff" | "admin";
type Loaded = { name: string; details: Detail[]; summary: SummaryItem[] };

// Read only: nothing is saved or changed here.
async function loadProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You are not logged in.");

  // First the profile row, then what the sign-up form saved with the account.
  const { data: row } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  const profile = (row ?? {}) as Record<string, unknown>;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;

  const pick = (key: string) => {
    const value = profile[key] ?? meta[key];
    return typeof value === "string" && value.trim() ? value : "Not provided";
  };

  return {
    name: pick("full_name"),
    details: [
      { label: "Full name", value: pick("full_name") },
      { label: "Username", value: pick("username") },
      { label: "Email", value: user.email ?? "Not provided" },
      { label: "Phone number", value: pick("phone") },
      { label: "Address", value: pick("address") },
    ] as Detail[],
  };
}

// Uses only getDevices() from lib. The database already returns the client's own devices
// to a client, and the engineer's own devices to an engineer.
async function loadSummary(role: Role): Promise<SummaryItem[]> {
  const devices = await getDevices();
  const ready = devices.filter((d) => d.status === "Ready for pickup").length;

  if (role === "client") {
    return [
      { label: "Devices at the service", value: String(devices.length), href: "/client/devices" },
      { label: "Ready for pickup", value: String(ready), href: "/client/devices" },
    ];
  }

  if (role === "admin") {
    return [];
  }

  return [
    { label: "Open repairs", value: String(devices.length - ready), href: "/staff/queue" },
    { label: "Ready for pickup", value: String(ready), href: "/staff/queue" },
  ];
}

export default function AccountPage({ role }: { role: Role }) {
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    // If the summary fails, the profile is still shown.
    Promise.all([loadProfile(), loadSummary(role).catch(() => [] as SummaryItem[])])
      .then(([profile, summary]) => setData({ name: profile.name, details: profile.details, summary }))
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your account."));
  }, [role]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-7 py-6">
        <h1 className="text-2xl font-bold">Account</h1>
        <p role="alert" className="mt-4 rounded-xl border border-border bg-surface p-4 text-sm">
          {error}
        </p>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="mx-auto max-w-3xl px-7 py-6">
        <h1 className="text-2xl font-bold">Account</h1>
        <p role="status" className="mt-4 text-sm text-muted">
          Loading your account...
        </p>
      </main>
    );
  }

  return (
    <AccountView
      name={data.name}
      roleLabel={role === "client" ? "Client" : role === "admin" ? "Admin" : "Engineer"}
      details={data.details}
      summaryTitle={role === "client" ? "Your repairs" : "Your work"}
      summary={data.summary}
    />
  );
}