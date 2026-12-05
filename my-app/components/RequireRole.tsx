"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Role = "client" | "engineer";
const HOME: Record<Role, string> = { client: "/client/devices", engineer: "/staff/queue" };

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

      const actual: Role = profile?.role === "engineer" ? "engineer" : "client";

      if (actual !== role) router.replace(HOME[actual]);
      else if (!cancelled) setAllowed(true);
    }

    check();
    return () => { cancelled = true; };
  }, [role, router]);

  return allowed ? <>{children}</> : null;
}