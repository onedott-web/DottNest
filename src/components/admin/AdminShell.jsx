"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CreditCard,
  Activity,
  LayoutDashboard,
  Layers,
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
    <div className="dn-admin-root">
      <div
        className={`dn-admin-backdrop ${mobileOpen ? "is-open" : ""}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <aside className={`dn-admin-sidebar ${mobileOpen ? "is-open" : ""}`}>
        <div>
          <div className="dn-admin-brand">
            <Link href="/" aria-label="DottNest Home">
              <Image
                src="/dottnest-wordmark.png"
                alt="DottNest"
                width={136}
                height={19}
                style={{ width: 136, height: "auto" }}
              />
            </Link>
            <span className="dn-admin-badge">Admin</span>
          </div>

          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="dn-admin-nav-group">
              <span className="dn-admin-nav-label">{group.label}</span>
              <nav className="dn-admin-nav" aria-label={group.label}>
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
                      className={active ? "is-active" : ""}
                      onClick={() => setMobileOpen(false)}
                    >
                      <Icon size={17} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        <div className="dn-admin-side-foot">
          {adminEmail ? (
            <div className="dn-admin-account-card">
              <span className="dn-admin-avatar" aria-hidden="true">
                {getInitials(adminEmail)}
              </span>
              <div className="dn-admin-account-meta">
                <strong title={adminEmail}>{adminEmail}</strong>
                <span>Administrator</span>
              </div>
            </div>
          ) : null}
          <button type="button" className="dn-admin-btn" onClick={handleSignOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="dn-admin-main">
        <header className="dn-admin-topbar">
          <div className="dn-admin-topbar-left">
            <button
              type="button"
              className="dn-admin-btn dn-admin-menu-btn"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
              Menu
            </button>
            <div className="dn-admin-breadcrumb">
              Admin / <strong>{getPageTitle(pathname)}</strong>
            </div>
          </div>

          <div className="dn-admin-topbar-right">
            <span className="dn-admin-health"><Activity size={14} /> Systems online</span>
          </div>
        </header>

        <main className="dn-admin-content">{children}</main>
      </div>
    </div>
  );
}
