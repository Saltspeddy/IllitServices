"use client";

import Link from "next/link";
import SignOutButton from "@/components/SignOutButton";
import NotificationBell from "@/components/NotificationBell";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Only /queue exists for now. The other links show a 404 until you build those pages.
const LINKS = [
  { href: "/staff/registerdevices", label: "Register devices" },
  { href: "/staff/queue", label: "My queue" },
  { href: "/staff/messages", label: "Chat" },
  // { href: "/staff/refurbishing", label: "Refurbishing" },
  { href: "/staff/account", label: "Account" }
];

export default function EngineerLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname() ?? "";
  const isActive = (href: string) => pathname.startsWith(href);

  return (
    <div className="min-h-screen bg-background text-foreground md:flex">
      {/* Desktop: sidebar */}
      <aside className="hidden w-56 shrink-0 flex-col border-r border-border bg-surface p-4 md:flex">
        <div className="mb-6 flex items-center justify-between px-3">
          <div className="inline-flex items-center gap-[5px] whitespace-nowrap font-[Arial] text-[22px] tracking-[-1px]">
      <span className="font-extrabold text-foreground">
        Illit
      </span>

      <span className="font-medium text-accent">
        Services
      </span>
    </div>
          <NotificationBell />
        </div>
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
        <div className="mt-auto pt-4" />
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
  );
}
