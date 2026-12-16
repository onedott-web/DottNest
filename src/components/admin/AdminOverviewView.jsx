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
    <>
      <div className="dn-admin-head">
        <div>
          <h1>Admin Overview</h1>
          <p>Monitor verified accounts, workspace usage time, login/logout activity, and daily trends.</p>
        </div>
        <button type="button" className="dn-admin-btn" onClick={loadOverview} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error ? <div className="dn-admin-pill dn-pill-danger">{error}</div> : null}

      <section className="dn-admin-kpis">
        <div className="dn-admin-kpi">
          <div className="dn-admin-kpi-top">
            <span className="dn-admin-kpi-label">Total Users</span>
            <span className="dn-admin-kpi-icon">
              <Users size={17} />
            </span>
          </div>
          <span className="dn-admin-kpi-val">{loading ? "—" : m.totalUsers ?? 0}</span>
          <span className="dn-admin-kpi-sub">
            {m.activeUsers ?? 0} active · {m.suspendedUsers ?? 0} suspended
          </span>
        </div>

        <div className="dn-admin-kpi">
          <div className="dn-admin-kpi-top">
            <span className="dn-admin-kpi-label">Active Today</span>
            <span className="dn-admin-kpi-icon">
              <Activity size={17} />
            </span>
          </div>
          <span className="dn-admin-kpi-val">{loading ? "—" : m.activeToday ?? 0}</span>
          <span className="dn-admin-kpi-sub">{m.totalSessions ?? 0} total sessions</span>
        </div>

        <div className="dn-admin-kpi">
          <div className="dn-admin-kpi-top">
            <span className="dn-admin-kpi-label">Total Usage Time</span>
            <span className="dn-admin-kpi-icon">
              <Clock size={17} />
            </span>
          </div>
          <span className="dn-admin-kpi-val">{loading ? "—" : formatDuration(m.totalUsageSeconds ?? 0)}</span>
          <span className="dn-admin-kpi-sub">Tracked across workspace</span>
        </div>

        <div className="dn-admin-kpi">
          <div className="dn-admin-kpi-top">
            <span className="dn-admin-kpi-label">Subscriptions</span>
            <span className="dn-admin-kpi-icon">
              <CreditCard size={17} />
            </span>
          </div>
          <span className="dn-admin-kpi-val">{loading ? "—" : m.activeSubscriptions ?? 0}</span>
          <span className="dn-admin-kpi-sub">{m.pendingInvites ?? 0} pending Gmail invites</span>
        </div>
      </section>

      <section className="dn-admin-grid-2">
        <div className="dn-admin-card">
          <div className="dn-admin-card-head">
            <h2>14-Day Usage &amp; Login Trend</h2>
          </div>
          <DailyUsageChart data={data?.dailyChart || []} showLogins />
        </div>

        <div className="dn-admin-card">
          <div className="dn-admin-card-head">
            <h2>Auth Providers</h2>
          </div>
          <ProviderBreakdown items={data?.providerBreakdown || []} />
        </div>
      </section>

      <section className="dn-admin-card">
        <div className="dn-admin-card-head">
          <h2>Recent Login &amp; Logout Activity</h2>
          <Link href="/admin/logs" className="dn-admin-btn">
            All logs <ArrowRight size={15} />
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
                        <div style={{ fontSize: "0.8rem", color: "#696259" }}>{log.user?.email}</div>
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
                  <td colSpan={4} style={{ color: "#696259" }}>
                    No login or logout events recorded yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      <section className="dn-admin-card">
        <div className="dn-admin-card-head">
          <h2>Recent Signups</h2>
          <Link href="/admin/users" className="dn-admin-btn">
            Manage users <ArrowRight size={15} />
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
                        <div style={{ fontSize: "0.82rem", color: "#696259" }}>{u.email}</div>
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
                  <td colSpan={5} style={{ color: "#696259" }}>
                    No user profiles synced yet.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
