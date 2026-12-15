import type { ReactNode } from "react";
import RequireRole from "@/components/RequireRole";
import ClientLayout from "@/components/ClientLayout";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RequireRole role="client">
      <ClientLayout>{children}</ClientLayout>
    </RequireRole>
  );
}