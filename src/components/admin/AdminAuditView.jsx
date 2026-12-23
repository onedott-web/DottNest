"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, Search } from "lucide-react";

export default function AdminAuditView() {
  const [tab, setTab] = useState("activity");
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadLogs = useCallback(
    async (page = 1, activeTab = tab) => {
      setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams({
          type: activeTab,
          page: String(page),
          limit: "25",
          ...(filter.trim() ? { filter: filter.trim() } : {}),
        });
        const res = await fetch(`/api/admin/audit-logs?${qs.toString()}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json?.error?.message || "Failed to load logs");
        }
        setRows(activeTab === "activity" ? json.data.activityLogs || [] : json.data.logs || []);
        setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setError(err?.message || "Failed to load logs");
      } finally {
        setLoading(false);
      }
    },
    [tab, filter]
  );

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      type: tab,
      page: "1",
      limit: "25",
      ...(filter.trim() ? { filter: filter.trim() } : {}),
    });
    fetch(`/api/admin/audit-logs?${qs.toString()}`, { cache: "no-store" })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setError(json?.error?.message || "Failed to load logs");
        } else {
          setError("");
          setRows(tab === "activity" ? json.data.activityLogs || [] : json.data.logs || []);
          setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load logs");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tab, filter]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#101217] sm:text-3xl">
            Activity &amp; Audit Logs
          </h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Review user login/logout history and administrative changes in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadLogs(pagination.page, tab)}
          disabled={loading}
          className="inline-flex h-10 w-fit cursor-pointer items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-bold !text-[#101217] shadow-xs transition hover:border-[#101217]/30 disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {error ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
          {error}
        </div>
      ) : null}

      {/* Pill Tab Switcher */}
      <div
        className="inline-flex flex-wrap gap-1.5 rounded-full border border-[#E5E7EB] bg-white p-1 shadow-xs"
        role="tablist"
        aria-label="Log categories"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "activity"}
          onClick={() => {
            setFilter("");
            setTab("activity");
          }}
          className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition ${
            tab === "activity"
              ? "bg-[#101217] !text-white shadow-xs"
              : "!text-[#4B5563] hover:!text-[#101217]"
          }`}
        >
          Login &amp; Logout Activity
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "audit"}
          onClick={() => {
            setFilter("");
            setTab("audit");
          }}
          className={`cursor-pointer rounded-full px-4 py-2 text-xs font-bold transition ${
            tab === "audit"
              ? "bg-[#101217] !text-white shadow-xs"
              : "!text-[#4B5563] hover:!text-[#101217]"
          }`}
        >
          Admin Audit Logs
        </button>
      </div>

      {/* Main Table Card */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
        <div className="p-4 sm:px-5">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              placeholder={
                tab === "activity"
                  ? "Filter by LOGIN, LOGOUT, SIGNUP, name, or email..."
                  : "Filter by action (e.g. USER_UPDATED, PLAN_CREATED)..."
              }
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#FAFAF8] pl-9 pr-3.5 text-sm text-[#101217] outline-none transition focus:border-[#FB6107] focus:bg-white focus:ring-2 focus:ring-[#FB6107]/15"
            />
          </div>
        </div>

        <div className="overflow-x-auto border-t border-[#E5E7EB]">
          {tab === "activity" ? (
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead className="bg-[#FAFAF8]">
                <tr className="border-b border-[#E5E7EB] font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                  <th className="py-2.5 pl-5 pr-4">User</th>
                  <th className="px-4 py-2.5">Event</th>
                  <th className="px-4 py-2.5">Provider</th>
                  <th className="py-2.5 pl-4 pr-5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6] tabular-nums">
                {rows.map((log) => (
                  <tr key={log.id} className="transition hover:bg-[#FAFAF8]/70">
                    <td className="py-3 pl-5 pr-4">
                      <Link
                        href={`/admin/users/${log.user?.id}`}
                        className="text-xs font-bold !text-[#101217] hover:!text-[#FB6107]"
                      >
                        {log.user?.fullName || log.user?.email || "User"}
                      </Link>
                      <div className="text-[11px] text-[#6B7280]">{log.user?.email}</div>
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
                {!loading && !rows.length ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-sm text-[#6B7280]">
                      No login or logout events recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          ) : (
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-[#FAFAF8]">
                <tr className="border-b border-[#E5E7EB] font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                  <th className="py-2.5 pl-5 pr-4">Action</th>
                  <th className="px-4 py-2.5">Target</th>
                  <th className="px-4 py-2.5">Actor</th>
                  <th className="px-4 py-2.5">Details</th>
                  <th className="py-2.5 pl-4 pr-5 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6] tabular-nums">
                {rows.map((log) => (
                  <tr key={log.id} className="transition hover:bg-[#FAFAF8]/70">
                    <td className="py-3 pl-5 pr-4 font-mono text-xs font-bold text-[#FB6107]">{log.action}</td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#101217]">
                      {log.targetType}
                      {log.targetId ? ` · ${log.targetId.slice(0, 8)}…` : ""}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4B5563]">{log.actor?.email || "System"}</td>
                    <td className="px-4 py-3">
                      <code className="block max-w-xs truncate rounded bg-[#FAFAF8] px-2 py-1 font-mono text-[11px] text-[#4B5563]">
                        {log.metadata ? JSON.stringify(log.metadata) : "—"}
                      </code>
                    </td>
                    <td className="py-3 pl-4 pr-5 text-right text-xs text-[#4B5563]">
                      {new Date(log.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
                {!loading && !rows.length ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-sm text-[#6B7280]">
                      No audit logs recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#FAFAF8] px-5 py-3 text-xs text-[#4B5563]">
          <span className="font-medium tabular-nums">
            Page <strong className="text-[#101217]">{pagination.page}</strong> of{" "}
            <strong className="text-[#101217]">{pagination.totalPages}</strong> ({pagination.total} events)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrev}
              onClick={() => loadLogs(pagination.page - 1, tab)}
              className="inline-flex h-7 cursor-pointer items-center rounded-md border border-[#E5E7EB] bg-white px-3 font-semibold !text-[#101217] transition hover:border-[#101217]/30 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNext}
              onClick={() => loadLogs(pagination.page + 1, tab)}
              className="inline-flex h-7 cursor-pointer items-center rounded-md border border-[#E5E7EB] bg-white px-3 font-semibold !text-[#101217] transition hover:border-[#101217]/30 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
