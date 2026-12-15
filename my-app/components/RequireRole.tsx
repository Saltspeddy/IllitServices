"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Role = "client" | "engineer" | "admin";

// Where each role lands. Anyone who opens another role's area is sent here.
const HOME: Record<Role, string> = {
  client: "/client/devices",
  engineer: "/staff/queue",
  admin: "/admin/statistics",
};

// This guard is only a convenience for the user. RLS in the database is the real security.
export default function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function check() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/");
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

      // Work out the real role explicitly: anything that is not admin or engineer is a client.
      const actual: Role =
        profile?.role === "admin" ? "admin" : profile?.role === "engineer" ? "engineer" : "client";

      if (actual !== role) router.replace(HOME[actual]);
      else if (!cancelled) setAllowed(true);
    }

    check();
    return () => { cancelled = true; };
  }, [role, router]);

  // While we check (or while we redirect), show a small message instead of a blank page.
  if (!allowed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p role="status" className="text-sm text-muted">Loading...</p>
      </div>
    );
  }

  return <>{children}</>;
}
