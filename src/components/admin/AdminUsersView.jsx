"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Eye, RefreshCw, Search } from "lucide-react";
import { formatDuration, getUserInitials } from "./AdminCharts";

export default function AdminUsersView() {
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");

  const loadUsers = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams({
          page: String(page),
          limit: "20",
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(roleFilter ? { role: roleFilter } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        });
        const res = await fetch(`/api/admin/users?${qs.toString()}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json?.error?.message || "Failed to load users");
        }
        setUsers(json.data.users || []);
        setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setError(err?.message || "Failed to load users");
      } finally {
        setLoading(false);
      }
    },
    [search, roleFilter, statusFilter]
  );

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      page: "1",
      limit: "20",
      ...(search.trim() ? { search: search.trim() } : {}),
      ...(roleFilter ? { role: roleFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    });
    fetch(`/api/admin/users?${qs.toString()}`, { cache: "no-store" })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setError(json?.error?.message || "Failed to load users");
        } else {
          setError("");
          setUsers(json.data.users || []);
          setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load users");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, roleFilter, statusFilter]);

  async function updateUserStatus(userId, status) {
    setSavingId(userId);
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, status }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Update failed");
      }
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...json.data.user } : u)));
    } catch (err) {
      setError(err?.message || "Update failed");
    } finally {
      setSavingId("");
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#101217] sm:text-3xl">Users &amp; Usage</h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Inspect user usage, login history, and account status.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadUsers(pagination.page)}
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

      {/* Main Card */}
      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
        {/* Filters */}
        <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5">
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="search"
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-[#FAFAF8] pl-9 pr-3.5 text-sm text-[#101217] outline-none transition focus:border-[#FB6107] focus:bg-white focus:ring-2 focus:ring-[#FB6107]/15"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101217] outline-none focus:border-[#FB6107]"
            >
              <option value="">All roles</option>
              <option value="OWNER">OWNER</option>
              <option value="ADMIN">ADMIN</option>
              <option value="USER">USER</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-lg border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#101217] outline-none focus:border-[#FB6107]"
            >
              <option value="">All statuses</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
          </div>
        </div>

        {/* Full-Bleed Table */}
        <div className="overflow-x-auto border-t border-[#E5E7EB]">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead className="bg-[#FAFAF8]">
              <tr className="border-b border-[#E5E7EB] font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                <th className="py-2.5 pl-5 pr-4">User</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Usage</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Last Sign-In</th>
                <th className="py-2.5 pl-4 pr-5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] tabular-nums">
              {users.map((u) => (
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
                        <div className="truncate text-[11px] text-[#6B7280]">
                          {u.email} · {u.authProvider}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs font-semibold text-[#101217]">{u.role}</td>
                  <td className="px-4 py-3">
                    <div className="text-xs font-bold text-[#101217]">{formatDuration(u.totalActiveSeconds)}</div>
                    <div className="text-[11px] text-[#6B7280]">{u.totalSessions || 0} sessions</div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={u.status}
                      disabled={savingId === u.id}
                      onChange={(e) => updateUserStatus(u.id, e.target.value)}
                      className={`h-7 rounded-md border px-2 font-mono text-[11px] font-bold outline-none ${
                        u.status === "ACTIVE"
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-red-200 bg-red-50 text-red-700"
                      }`}
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B5563]">
                    {u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleString() : "—"}
                  </td>
                  <td className="py-3 pl-4 pr-5 text-right">
                    <Link
                      href={`/admin/users/${u.id}`}
                      aria-label={`View logs for ${u.fullName || u.email}`}
                      title="View user logs"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E5E7EB] bg-white !text-[#101217] transition hover:border-[#FB6107] hover:!text-[#FB6107]"
                    >
                      <Eye size={14} aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {!loading && !users.length ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-[#6B7280]">
                    No matching users found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#FAFAF8] px-5 py-3 text-xs text-[#4B5563]">
          <span className="font-medium tabular-nums">
            Page <strong className="text-[#101217]">{pagination.page}</strong> of{" "}
            <strong className="text-[#101217]">{pagination.totalPages}</strong> ({pagination.total} users)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!pagination.hasPrev}
              onClick={() => loadUsers(pagination.page - 1)}
              className="inline-flex h-7 cursor-pointer items-center rounded-md border border-[#E5E7EB] bg-white px-3 font-semibold !text-[#101217] transition hover:border-[#101217]/30 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={!pagination.hasNext}
              onClick={() => loadUsers(pagination.page + 1)}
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
