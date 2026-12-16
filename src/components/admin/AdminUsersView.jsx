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
    <>
      <div className="dn-admin-head">
        <div>
          <h1>Users</h1>
          <p>Inspect user usage, login history, and account status. Click any user to view full activity logs.</p>
        </div>
        <button type="button" className="dn-admin-btn" onClick={() => loadUsers(pagination.page)} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error ? <div className="dn-admin-pill dn-pill-danger">{error}</div> : null}

      <section className="dn-admin-card">
        <div className="dn-admin-toolbar">
          <div style={{ position: "relative", flex: "1 1 240px" }}>
            <Search
              size={15}
              style={{ position: "absolute", left: 11, top: 11, color: "#696259", pointerEvents: "none" }}
            />
            <input
              type="search"
              className="dn-admin-input"
              style={{ width: "100%", paddingLeft: 34 }}
              placeholder="Search name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="dn-admin-select" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All roles</option>
            <option value="OWNER">OWNER</option>
            <option value="ADMIN">ADMIN</option>
            <option value="USER">USER</option>
          </select>
          <select className="dn-admin-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </select>
        </div>

        <div className="dn-admin-table-wrap">
          <table className="dn-admin-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Usage</th>
                <th>Status</th>
                <th>Last Sign-In</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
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
                        <div style={{ fontSize: "0.82rem", color: "#696259" }}>
                          {u.email} · {u.authProvider}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="dn-admin-pill dn-pill-muted">{u.role}</span>
                  </td>
                  <td>
                    <strong>{formatDuration(u.totalActiveSeconds)}</strong>
                    <div style={{ fontSize: "0.78rem", color: "#696259" }}>{u.totalSessions || 0} sessions</div>
                  </td>
                  <td>
                    <select
                      className="dn-admin-select"
                      value={u.status}
                      disabled={savingId === u.id}
                      onChange={(e) => updateUserStatus(u.id, e.target.value)}
                    >
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="SUSPENDED">SUSPENDED</option>
                    </select>
                  </td>
                  <td>{u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleString() : "—"}</td>
                  <td>
                    <Link
                      href={`/admin/users/${u.id}`}
                      className="dn-admin-btn dn-admin-icon-btn"
                      aria-label={`View logs for ${u.fullName || u.email}`}
                      title="View user logs"
                    >
                      <Eye size={17} aria-hidden="true" />
                    </Link>
                  </td>
                </tr>
              ))}
              {!loading && !users.length ? (
                <tr>
                  <td colSpan={6} style={{ color: "#696259" }}>
                    No matching users found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="dn-admin-pagination">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="dn-admin-btn"
              disabled={!pagination.hasPrev}
              onClick={() => loadUsers(pagination.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="dn-admin-btn"
              disabled={!pagination.hasNext}
              onClick={() => loadUsers(pagination.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
