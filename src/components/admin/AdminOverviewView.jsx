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
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#101217]">
            Recent Login &amp; Logout Activity
          </h2>
          <Link
            href="/admin/logs"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAF8] px-3 text-xs font-bold !text-[#101217] transition hover:border-[#101217]/30"
          >
            All logs <ArrowRight size={13} />
          </Link>
        </div>
        <div className="overflow-x-auto border-t border-[#E5E7EB]">
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead className="bg-[#FAFAF8]">
              <tr className="border-b border-[#E5E7EB] font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                <th className="py-2.5 pl-5 pr-4">User</th>
                <th className="px-4 py-2.5">Event</th>
                <th className="px-4 py-2.5">Provider</th>
                <th className="py-2.5 pl-4 pr-5 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] tabular-nums">
              {(data?.recentActivity || []).map((log) => (
                <tr key={log.id} className="transition hover:bg-[#FAFAF8]/70">
                  <td className="py-3 pl-5 pr-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#101217] font-mono text-[11px] font-bold text-white"
                        aria-hidden="true"
                      >
                        {getUserInitials(log.user?.fullName, log.user?.email)}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/admin/users/${log.user?.id}`}
                          className="text-xs font-bold !text-[#101217] hover:!text-[#FB6107]"
                        >
                          {log.user?.fullName || log.user?.email || "User"}
                        </Link>
                        <div className="truncate text-[11px] text-[#6B7280]">{log.user?.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#101217]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          log.event === "LOGIN"
                            ? "bg-emerald-500"
                            : log.event === "LOGOUT"
                              ? "bg-[#9CA3AF]"
                              : "bg-[#FB6107]"
                        }`}
                      />
                      {log.event}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B5563]">{log.provider || "email"}</td>
                  <td className="py-3 pl-4 pr-5 text-right text-xs text-[#4B5563]">
                    {new Date(log.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
              {!loading && !(data?.recentActivity || []).length ? (
                <tr>
                  <td colSpan={4} className="py-8 text-center text-sm text-[#6B7280]">
                    No login or logout events recorded yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* Recent Signups */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#101217]">Recent Signups</h2>
          <Link
            href="/admin/users"
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5E7EB] bg-[#FAFAF8] px-3 text-xs font-bold !text-[#101217] transition hover:border-[#101217]/30"
          >
            Manage users <ArrowRight size={13} />
          </Link>
        </div>
        <div className="overflow-x-auto border-t border-[#E5E7EB]">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead className="bg-[#FAFAF8]">
              <tr className="border-b border-[#E5E7EB] font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                <th className="py-2.5 pl-5 pr-4">User</th>
                <th className="px-4 py-2.5">Provider</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="py-2.5 pl-4 pr-5 text-right">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] tabular-nums">
              {(data?.recentUsers || []).map((u) => (
                <tr key={u.id} className="transition hover:bg-[#FAFAF8]/70">
                  <td className="py-3 pl-5 pr-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#101217] font-mono text-[11px] font-bold text-white"
                        aria-hidden="true"
                      >
                        {getUserInitials(u.fullName, u.email)}
                      </span>
                      <div className="min-w-0">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="text-xs font-bold !text-[#101217] hover:!text-[#FB6107]"
                        >
                          {u.fullName || "—"}
                        </Link>
                        <div className="truncate text-[11px] text-[#6B7280]">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B5563]">{u.authProvider}</td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#101217]">{u.role}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#101217]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          u.status === "ACTIVE" ? "bg-emerald-500" : "bg-red-500"
                        }`}
                      />
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 pl-4 pr-5 text-right text-xs text-[#4B5563]">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                </tr>
              ))}
              {!loading && !(data?.recentUsers || []).length ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-sm text-[#6B7280]">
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
