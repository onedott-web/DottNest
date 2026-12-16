"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Calendar, Clock, LogIn, RefreshCw, ShieldCheck } from "lucide-react";
import { DailyUsageChart, formatDuration, getUserInitials } from "./AdminCharts";

export default function AdminUserDetailView({ userId }) {
  const [data, setData] = useState(null);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [eventFilter, setEventFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingStatus, setSavingStatus] = useState(false);
  const [error, setError] = useState("");

  const loadDetail = useCallback(
    async (page = 1) => {
      setLoading(true);
      setError("");
      try {
        const qs = new URLSearchParams({
          page: String(page),
          limit: "20",
          ...(eventFilter ? { event: eventFilter } : {}),
        });
        const res = await fetch(`/api/admin/users/${userId}?${qs.toString()}`, { cache: "no-store" });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          throw new Error(json?.error?.message || "Failed to load user details");
        }
        setData(json.data);
        setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
      } catch (err) {
        setError(err?.message || "Failed to load user details");
      } finally {
        setLoading(false);
      }
    },
    [userId, eventFilter]
  );

  useEffect(() => {
    let active = true;
    const qs = new URLSearchParams({
      page: "1",
      limit: "20",
      ...(eventFilter ? { event: eventFilter } : {}),
    });
    fetch(`/api/admin/users/${userId}?${qs.toString()}`, { cache: "no-store" })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setError(json?.error?.message || "Failed to load user details");
        } else {
          setError("");
          setData(json.data);
          setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load user details");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [userId, eventFilter]);

  async function toggleStatus(nextStatus) {
    setSavingStatus(true);
    setError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Status update failed");
      }
      setData((prev) => (prev ? { ...prev, user: { ...prev.user, status: json.data.user.status } } : prev));
    } catch (err) {
      setError(err?.message || "Status update failed");
    } finally {
      setSavingStatus(false);
    }
  }

  const user = data?.user;
  const usage = data?.usageSummary || {};

  return (
    <>
      <div className="dn-admin-head">
        <div className="dn-user-hero">
          <span className="dn-admin-avatar dn-admin-avatar-lg" aria-hidden="true">
            {getUserInitials(user?.fullName, user?.email)}
          </span>
          <div>
            <Link href="/admin/users" className="dn-admin-btn" style={{ marginBottom: 8 }}>
              <ArrowLeft size={15} /> Back to Users
            </Link>
            <h1>{user?.fullName || user?.email || "User Details"}</h1>
            <p>
              {user?.email || "Loading..."} · Role:{" "}
              <span className="dn-admin-pill dn-pill-muted">{user?.role || "—"}</span> · Auth:{" "}
              <strong>{user?.authProvider || "—"}</strong>
            </p>
          </div>
        </div>

        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          {user ? (
            <select
              className="dn-admin-select"
              value={user.status}
              disabled={savingStatus}
              onChange={(e) => toggleStatus(e.target.value)}
              aria-label="Account status"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
          ) : null}
          <button type="button" className="dn-admin-btn" onClick={() => loadDetail(pagination.page)} disabled={loading}>
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      </div>

      {error ? <div className="dn-admin-pill dn-pill-danger">{error}</div> : null}

      <section className="dn-admin-kpis">
        <div className="dn-admin-kpi">
          <div className="dn-admin-kpi-top">
            <span className="dn-admin-kpi-label">Total Time Used</span>
            <span className="dn-admin-kpi-icon">
              <Clock size={17} />
            </span>
          </div>
          <span className="dn-admin-kpi-val">{loading ? "—" : formatDuration(usage.totalActiveSeconds)}</span>
          <span className="dn-admin-kpi-sub">Accumulated in workspace</span>
        </div>
        <div className="dn-admin-kpi">
          <div className="dn-admin-kpi-top">
            <span className="dn-admin-kpi-label">Login Sessions</span>
            <span className="dn-admin-kpi-icon">
              <LogIn size={17} />
            </span>
          </div>
          <span className="dn-admin-kpi-val">{loading ? "—" : usage.totalSessions ?? 0}</span>
          <span className="dn-admin-kpi-sub">Tracked sign-in sessions</span>
        </div>
        <div className="dn-admin-kpi">
          <div className="dn-admin-kpi-top">
            <span className="dn-admin-kpi-label">Email Verified</span>
            <span className="dn-admin-kpi-icon">
              <ShieldCheck size={17} />
            </span>
          </div>
          <span className="dn-admin-kpi-val">{user?.emailVerified ? "Yes" : "Pending"}</span>
          <span className="dn-admin-kpi-sub">
            Joined {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
          </span>
        </div>
        <div className="dn-admin-kpi">
          <div className="dn-admin-kpi-top">
            <span className="dn-admin-kpi-label">Last Sign-In</span>
            <span className="dn-admin-kpi-icon">
              <Calendar size={17} />
            </span>
          </div>
          <span className="dn-admin-kpi-val" style={{ fontSize: "1.1rem" }}>
            {user?.lastSignInAt ? new Date(user.lastSignInAt).toLocaleString() : "—"}
          </span>
          <span className="dn-admin-kpi-sub">Most recent verified session</span>
        </div>
      </section>

      <section className="dn-admin-card">
        <div className="dn-admin-card-head">
          <h2>14-Day Personal Usage</h2>
        </div>
        <DailyUsageChart data={data?.dailyUsage || []} showLogins={false} />
      </section>

      <section className="dn-admin-card">
        <div className="dn-admin-card-head">
          <h2>Login &amp; Logout History</h2>
          <select className="dn-admin-select" value={eventFilter} onChange={(e) => setEventFilter(e.target.value)}>
            <option value="">All events</option>
            <option value="LOGIN">LOGIN</option>
            <option value="LOGOUT">LOGOUT</option>
            <option value="SIGNUP">SIGNUP</option>
          </select>
        </div>

        <div className="dn-admin-table-wrap">
          <table className="dn-admin-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Provider</th>
                <th>Device / Browser</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {(data?.activityLogs || []).map((log) => (
                <tr key={log.id}>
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
                  <td style={{ maxWidth: 340, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {log.userAgent || "—"}
                  </td>
                  <td>{new Date(log.createdAt).toLocaleString()}</td>
                </tr>
              ))}
              {!loading && !(data?.activityLogs || []).length ? (
                <tr>
                  <td colSpan={4} style={{ color: "#696259" }}>
                    No login or logout events recorded for this user yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="dn-admin-pagination">
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total} events)
          </span>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="dn-admin-btn"
              disabled={!pagination.hasPrev}
              onClick={() => loadDetail(pagination.page - 1)}
            >
              Previous
            </button>
            <button
              type="button"
              className="dn-admin-btn"
              disabled={!pagination.hasNext}
              onClick={() => loadDetail(pagination.page + 1)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
