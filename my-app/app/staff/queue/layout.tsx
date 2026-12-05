import type { ReactNode } from "react";
import RequireRole from "@/components/RequireRole";
import EngineerLayout from "@/components/EngineerLayout";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <RequireRole role="engineer">
      <EngineerLayout>{children}</EngineerLayout>
    </RequireRole>
  );
}