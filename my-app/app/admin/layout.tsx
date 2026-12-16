"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import RequireRole from "@/components/RequireRole";

// /admin/listings (refurbished devices for sale) is not built yet, so that link shows a 404 for now.
const LINKS = [
  { href: "/admin/statistics", label: "Statistics" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/listings", label: "Shop listings" },
  { href: "/admin/account", label: "Account" }
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const isActive = (href: string) => pathname.startsWith(href);

  // RequireRole sends every non-admin to their own home page (and signed-out visitors to "/").
  return (
    <RequireRole role="admin">
    <div className="min-h-screen bg-background text-foreground md:flex">
      {/* Desktop: sidebar */}
      <aside className="hidden w-56 shrink-0 border-r border-border bg-surface p-4 md:block">
        <div className="px-3 text-lg font-bold tracking-tight">Illit Services</div>
        <div className="mb-6 px-3 text-xs text-muted">Administration</div>
        <nav className="flex flex-col gap-1" aria-label="Main">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={
                "rounded-lg px-3 py-2.5 text-sm transition-colors " +
                (isActive(l.href)
                  ? "bg-accent-soft font-semibold text-foreground"
                  : "font-medium text-muted hover:text-foreground")
              }
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </aside>

      {/* The current page */}
      <div className="min-w-0 flex-1 pb-20 md:pb-0">{children}</div>

      {/* Mobile: bottom tab bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 flex h-16 border-t border-border bg-surface md:hidden"
      >
        {LINKS.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={isActive(l.href) ? "page" : undefined}
            className={
              "flex flex-1 items-center justify-center px-1 text-center text-xs " +
              (isActive(l.href) ? "font-semibold text-accent" : "font-medium text-muted")
            }
          >
            {l.label}
          </Link>
        ))}
      </nav>
    </div>
    </RequireRole>
  );
}
