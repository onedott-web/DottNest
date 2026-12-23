"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  CreditCard,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquarePlus,
  ScrollText,
  Users,
  X,
} from "lucide-react";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import "@/app/admin/admin.css";

const NAV_GROUPS = [
  {
    label: "Analytics",
    items: [
      { href: "/admin", label: "Overview", icon: LayoutDashboard },
      { href: "/admin/logs", label: "Activity & Logs", icon: ScrollText },
      { href: "/admin/feedback", label: "Feedback", icon: MessageSquarePlus },
    ],
  },
  {
    label: "Management",
    items: [
      { href: "/admin/users", label: "Users & Usage", icon: Users },
      { href: "/admin/plans", label: "Plans", icon: Layers },
      { href: "/admin/subscriptions", label: "Subscriptions & Seats", icon: CreditCard },
    ],
  },
];

function getInitials(email = "") {
  const clean = email.split("@")[0] || "A";
  return clean.slice(0, 2).toUpperCase();
}

function getPageTitle(pathname = "") {
  if (pathname === "/admin") return "Overview";
  if (pathname.startsWith("/admin/users/")) return "User Activity";
  if (pathname.startsWith("/admin/users")) return "Users & Usage";
  if (pathname.startsWith("/admin/plans")) return "Plans";
  if (pathname.startsWith("/admin/subscriptions")) return "Subscriptions & Seats";
  if (pathname.startsWith("/admin/logs")) return "Activity & Audit Logs";
  if (pathname.startsWith("/admin/feedback")) return "User Feedback";
  return "Console";
}

export default function AdminShell({ children, adminEmail = "" }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleSignOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      const supabase = getSupabaseBrowserClient();
      await supabase.auth.signOut();
    } finally {
      router.replace("/login");
      router.refresh();
    }
  }

  return (
    <div className="min-h-dvh bg-[#FAFAF8] text-[#101217] lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#101217]/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Obsidian Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[248px] flex-col justify-between border-r border-white/10 bg-[#101217] px-3.5 py-4 text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="overflow-y-auto">
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-1.5 pb-4">
            <Link
              href="/"
              aria-label="DottNest Home"
              className="inline-flex items-center rounded-lg bg-white px-2.5 py-1.5 transition hover:opacity-90"
            >
              <Image
                src="/dottnest-wordmark.png"
                alt="DottNest"
                width={116}
                height={16}
                className="block h-auto w-[116px]"
              />
            </Link>
            <span className="rounded-md border border-[#FB6107]/40 bg-[#FB6107]/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FB6107]">
              Admin
            </span>
          </div>

          {/* Nav Groups */}
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mt-5">
              <div className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white/40">
                {group.label}
              </div>
              <nav className="space-y-0.5" aria-label={group.label}>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`relative flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition ${
                        active
                          ? "bg-white/10 !text-white font-semibold"
                          : "!text-white/65 hover:bg-white/[0.05] hover:!text-white"
                      }`}
                    >
                      {active ? (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-full bg-[#FB6107]"
                        />
                      ) : null}
                      <Icon size={15} className={active ? "text-[#FB6107]" : "text-white/45"} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Sidebar Footer */}
        <div className="mt-4 space-y-2 border-t border-white/10 pt-3.5">
          {adminEmail ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.04] p-2.5">
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#FB6107] font-mono text-xs font-extrabold text-white"
                aria-hidden="true"
              >
                {getInitials(adminEmail)}
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-white" title={adminEmail}>
                  {adminEmail}
                </div>
                <div className="text-[11px] text-white/50">Administrator</div>
              </div>
            </div>
          ) : null}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-3 text-xs font-semibold !text-white/85 transition hover:border-white/25 hover:bg-white/10 hover:!text-white"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-[#E5E7EB] bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-bold !text-[#101217] lg:hidden"
            >
              {mobileOpen ? <X size={15} /> : <Menu size={15} />}
              <span>Menu</span>
            </button>
            <div className="text-xs font-medium text-[#6B7280] sm:text-sm">
              Admin <span className="mx-1.5 text-[#D1D5DB]">/</span>{" "}
              <strong className="font-bold text-[#101217]">{getPageTitle(pathname)}</strong>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-3 py-1 text-xs font-semibold text-[#101217]">
            <Activity size={12} className="text-emerald-600" />
            <span className="hidden sm:inline">Systems online</span>
            <span className="sm:hidden">Online</span>
          </span>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
