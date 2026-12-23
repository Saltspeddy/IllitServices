"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { getDevices } from "@/lib/devices";
import type { ProfileValues } from "@/lib/profile";
import AccountView, { type Detail, type SummaryItem } from "@/components/AccountView";
import EditDetailsDialog, { type SaveResult } from "@/components/EditDetailsDialog";

type Role = "client" | "staff" | "admin";
type Loaded = { name: string; details: Detail[]; values: ProfileValues; summary: SummaryItem[] };

// Reads the logged-in user's details. Nothing is saved or changed here.
async function loadProfile() {
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("You are not logged in.");

  // First the profile row (only the four columns we show, never the whole row), then what the sign-up
  // form saved with the account.
  const { data: row } = await supabase
    .from("profiles")
    .select("full_name, username, phone, address")
    .eq("id", user.id)
    .maybeSingle();
  const profile = (row ?? {}) as Record<string, unknown>;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;

  // The text of a field, or "" if there is none. The edit form starts from this.
  const raw = (key: string) => {
    const value = profile[key] ?? meta[key];
    return typeof value === "string" ? value.trim() : "";
  };
  // The same, but with "Not provided" for the card.
  const pick = (key: string) => raw(key) || "Not provided";

  // The email comes from the login account, not from the profile. After a change it stays the old one
  // until the new address is confirmed.
  const email = user.email ?? "";

  return {
    name: pick("full_name"),
    values: {
      fullName: raw("full_name"),
      username: raw("username"),
      email,
      phone: raw("phone"),
      address: raw("address"),
    } as ProfileValues,
    details: [
      { label: "Full name", value: pick("full_name") },
      { label: "Username", value: pick("username") },
      { label: "Email", value: email || "Not provided" },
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
  const [notices, setNotices] = useState<string[]>([]); // "Details saved", the email confirmation message

  useEffect(() => {
    // If the summary fails, the profile is still shown.
    Promise.all([loadProfile(), loadSummary(role).catch(() => [] as SummaryItem[])])
      .then(([profile, summary]) =>
        setData({ name: profile.name, details: profile.details, values: profile.values, summary })
      )
      .catch((e) => setError(e instanceof Error ? e.message : "Could not load your account."));
  }, [role]);

  // Called by the edit pop-up after something was saved. We read the profile again and update the card
  // (no page reload), and we tell the user what happened.
  async function handleSaved(result: SaveResult) {
    const messages: string[] = [];
    if (result.profileSaved) messages.push("Details saved");
    if (result.emailRequestedTo) {
      messages.push(
        `We sent a confirmation link to ${result.emailRequestedTo}. Your email changes after you confirm it.`
      );
    }
    setNotices(messages);

    try {
      const fresh = await loadProfile();
      setData((prev) =>
        prev ? { ...prev, name: fresh.name, details: fresh.details, values: fresh.values } : prev
      );
    } catch {
      // The save worked. If reading it back fails, the old values stay until the next visit.
    }
  }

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
      notices={notices}
      editAction={<EditDetailsDialog values={data.values} onSaved={handleSaved} onOpen={() => setNotices([])} />}
    />
  );
}
