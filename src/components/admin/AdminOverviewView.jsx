"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Activity, ArrowRight, Clock, CreditCard, RefreshCw, Users } from "lucide-react";
import { DailyUsageChart, ProviderBreakdown, formatDuration, getUserInitials } from "./AdminCharts";

export default function AdminOverviewView() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadOverview() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load overview");
      }
      setData(json.data);
    } catch (err) {
      setError(err?.message || "Failed to load overview");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setError(json?.error?.message || "Failed to load overview");
        } else {
          setData(json.data);
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load overview");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const m = data?.metrics || {};

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-white px-3 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FB6107] shadow-xs">
            Admin Console
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-[#101217] sm:text-3xl">
            Overview
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Monitor verified accounts, workspace usage time, login/logout activity, and daily trends.
          </p>
        </div>

        <button
          type="button"
          onClick={loadOverview}
          disabled={loading}
          className="inline-flex h-10 w-fit cursor-pointer items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-bold !text-[#101217] shadow-xs transition hover:border-[#101217]/30 disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      ) : null}

      {/* 4-Column Bento KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-xs transition hover:border-[#101217]/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">Total Users</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FB6107]/10 text-[#FB6107]">
              <Users size={17} />
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#101217]">
            {loading ? "—" : m.totalUsers ?? 0}
          </div>
          <div className="mt-1.5 text-xs font-medium text-[#4B5563]">
            {m.activeUsers ?? 0} active · {m.suspendedUsers ?? 0} suspended
          </div>
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-xs transition hover:border-[#101217]/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">Active Today</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#5271FF]/10 text-[#5271FF]">
              <Activity size={17} />
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#101217]">
            {loading ? "—" : m.activeToday ?? 0}
          </div>
          <div className="mt-1.5 text-xs font-medium text-[#4B5563]">
            {m.totalSessions ?? 0} total sessions
          </div>
        </div>

        <div className="rounded-3xl border border-[#101217] bg-[#101217] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-white/65">Usage Time</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-[#C6F36B]">
              <Clock size={17} />
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold tracking-tight text-white">
            {loading ? "—" : formatDuration(m.totalUsageSeconds ?? 0)}
          </div>
          <div className="mt-1.5 text-xs font-medium text-[#C6F36B]">
            Tracked across workspace
          </div>
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-5 shadow-xs transition hover:border-[#101217]/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#4B5563]">Subscriptions</span>
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#C5B8F5]/35 text-[#101217]">
              <CreditCard size={17} />
            </span>
          </div>
          <div className="mt-3 text-3xl font-extrabold tracking-tight text-[#101217]">
            {loading ? "—" : m.activeSubscriptions ?? 0}
          </div>
          <div className="mt-1.5 text-xs font-medium text-[#4B5563]">
            {m.pendingInvites ?? 0} pending invites
          </div>
        </div>
      </section>

      {/* Analytics Charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-[1.45fr_0.55fr]">
        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#101217]">14-Day Usage &amp; Login Trend</h2>
          </div>
          <DailyUsageChart data={data?.dailyChart || []} showLogins />
        </div>

        <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#101217]">Auth Providers</h2>
          </div>
          <ProviderBreakdown items={data?.providerBreakdown || []} />
        </div>
      </section>

      {/* Recent Login & Logout Activity */}
      <section className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-[#101217]">Recent Login &amp; Logout Activity</h2>
          <Link
            href="/admin/logs"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-4 text-xs font-bold !text-[#101217] transition hover:border-[#101217]/30"
          >
            All logs <ArrowRight size={14} />
          </Link>
        </div>
        <div className="dn-admin-table-wrap">
          <table className="dn-admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Event</th>
                <th>Provider</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentActivity || []).map((log) => (
                <tr key={log.id}>
                  <td>
                    <div className="dn-user-cell">
                      <span className="dn-admin-avatar" aria-hidden="true">
                        {getUserInitials(log.user?.fullName, log.user?.email)}
                      </span>
                      <div>
                        <Link href={`/admin/users/${log.user?.id}`} className="dn-user-link">
                          {log.user?.fullName || log.user?.email || "User"}
                        </Link>
                        <div className="text-xs text-[#4B5563]">{log.user?.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      className={`dn-admin-pill ${
                        log.event === "LOGIN"
                          ? "dn-pill-active"
                          : log.event === "LOGOUT"
                            ? "dn-pill-muted"
                            : "dn-pill-warn"
                      }`}
                    >
                      {log.event}
                    </span>
                  </td>
                  <td>{log.provider || "email"}</td>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {!loading && !(data?.recentActivity || []).length ? (
                <tr>
                  <td colSpan={4} className="text-[#4B5563]">
                    No login or logout events recorded yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Signups */}
      <section className="rounded-3xl border border-[#E5E7EB] bg-white p-6 shadow-xs">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-extrabold text-[#101217]">Recent Signups</h2>
          <Link
            href="/admin/users"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#FAFAF8] px-4 text-xs font-bold !text-[#101217] transition hover:border-[#101217]/30"
          >
            Manage users <ArrowRight size={14} />
          </Link>
        </div>
        <div className="dn-admin-table-wrap">
          <table className="dn-admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Provider</th>
                <th>Role</th>
                <th>Status</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {(data?.recentUsers || []).map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="dn-user-cell">
                      <span className="dn-admin-avatar" aria-hidden="true">
                        {getUserInitials(u.fullName, u.email)}
                      </span>
                      <div>
                        <Link href={`/admin/users/${u.id}`} className="dn-user-link">
                          {u.fullName || "—"}
                        </Link>
                        <div className="text-xs text-[#4B5563]">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>{u.authProvider}</td>
                  <td>
                    <span className="dn-admin-pill dn-pill-muted">{u.role}</span>
                  </td>
                  <td>
                    <span className={`dn-admin-pill ${u.status === "ACTIVE" ? "dn-pill-active" : "dn-pill-danger"}`}>
                      {u.status}
                    </span>
                  </td>
                  <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
              {!loading && !(data?.recentUsers || []).length ? (
                <tr>
                  <td colSpan={5} className="text-[#4B5563]">
                    No user profiles synced yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
