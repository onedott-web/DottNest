"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import "@/app/admin/admin.css";

export default function AdminFeedbackView() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [updatingId, setUpdatingId] = useState("");

  const loadFeedback = useCallback(async (targetPage = 1) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/feedback?page=${targetPage}&pageSize=20`, { cache: "no-store" });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.ok) {
        setItems(json.data?.items || []);
        setTotalPages(json.pagination?.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    startTransition(() => {
      loadFeedback(page);
    });
  }, [page, loadFeedback]);

  async function updateStatus(id, status) {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/admin/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setItems((prev) => prev.map((it) => (it.id === id ? { ...it, status } : it)));
      }
    } finally {
      setUpdatingId("");
    }
  }

  return (
    <div className="dn-admin-content" style={{ maxWidth: 1120, margin: "0 auto" }}>
      <div className="dn-admin-page-head">
        <div>
          <h1>User Feedback</h1>
          <p>Bug reports, feature requests, and general feedback submitted from DottNest.</p>
        </div>
      </div>

      <div className="dn-admin-card">
        {loading ? (
          <p className="dn-admin-muted">Loading feedback…</p>
        ) : items.length === 0 ? (
          <p className="dn-admin-muted">No feedback submissions yet.</p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="dn-admin-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>User / Email</th>
                  <th>Message</th>
                  <th>Page</th>
                  <th>Submitted</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="dn-admin-pill">{item.category}</span>
                    </td>
                    <td>{item.email || "Anonymous"}</td>
                    <td style={{ maxWidth: 380, whiteSpace: "pre-wrap" }}>{item.message}</td>
                    <td>{item.pagePath || "/"}</td>
                    <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                    <td>
                      <select
                        className="dn-admin-select"
                        value={item.status}
                        disabled={updatingId === item.id}
                        onChange={(e) => updateStatus(item.id, e.target.value)}
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="REVIEWED">REVIEWED</option>
                        <option value="RESOLVED">RESOLVED</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {totalPages > 1 && (
          <div className="dn-admin-pagination">
            <button
              type="button"
              className="dn-admin-btn"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              className="dn-admin-btn"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
