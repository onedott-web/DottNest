"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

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
    <>
      <div className="dn-admin-head">
        <div>
          <h1>Activity &amp; Audit Logs</h1>
          <p>Review user login/logout history and administrative changes in one place.</p>
        </div>
        <button type="button" className="dn-admin-btn" onClick={() => loadLogs(pagination.page, tab)} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error ? <div className="dn-admin-pill dn-pill-danger">{error}</div> : null}

      <div className="dn-admin-category-switcher" role="tablist" aria-label="Log categories">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "activity"}
          className={`dn-admin-tab ${tab === "activity" ? "is-active" : ""}`}
          onClick={() => {
            setFilter("");
            setTab("activity");
          }}
        >
          Login &amp; Logout Activity
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "audit"}
          className={`dn-admin-tab ${tab === "audit" ? "is-active" : ""}`}
          onClick={() => {
            setFilter("");
            setTab("audit");
          }}
        >
          Admin Audit Logs
        </button>
      </div>

      <section className="dn-admin-card">
        <div className="dn-admin-toolbar">
          <input
            type="search"
            className="dn-admin-input"
            style={{ flex: "1 1 260px" }}
            placeholder={
              tab === "activity"
                ? "Filter by LOGIN, LOGOUT, SIGNUP, name, or email..."
                : "Filter by action (e.g. USER_UPDATED, PLAN_CREATED)..."
            }
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>

        <div className="dn-admin-table-wrap">
          {tab === "activity" ? (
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
                {rows.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <Link href={`/admin/users/${log.user?.id}`} className="dn-user-link">
                        {log.user?.fullName || log.user?.email || "User"}
                      </Link>
                      <div style={{ fontSize: "0.8rem", color: "#696259" }}>{log.user?.email}</div>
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
                {!loading && !rows.length ? (
                  <tr>
                    <td colSpan={4} style={{ color: "#696259" }}>
                      No login or logout events recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          ) : (
            <table className="dn-admin-table">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Actor</th>
                  <th>Details</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((log) => (
                  <tr key={log.id}>
                    <td>
                      <span className="dn-admin-pill dn-pill-warn">{log.action}</span>
                    </td>
                    <td>
                      {log.targetType}
                      {log.targetId ? ` · ${log.targetId.slice(0, 8)}…` : ""}
                    </td>
                    <td>{log.actor?.email || "System"}</td>
                    <td>
                      <code style={{ fontSize: "0.78rem", color: "#403d39" }}>
                        {log.metadata ? JSON.stringify(log.metadata) : "—"}
                      </code>
                    </td>
                    <td>{new Date(log.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
                {!loading && !rows.length ? (
                  <tr>
                    <td colSpan={5} style={{ color: "#696259" }}>
                      No audit logs recorded yet.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          )}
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
              onClick={() => loadLogs(pagination.page - 1, tab)}
            >
              Previous
            </button>
            <button
              type="button"
              className="dn-admin-btn"
              disabled={!pagination.hasNext}
              onClick={() => loadLogs(pagination.page + 1, tab)}
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </>
  );
}
