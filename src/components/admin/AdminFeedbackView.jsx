"use client";

import { startTransition, useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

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
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#101217] sm:text-3xl">User Feedback</h1>
          <p className="mt-1 text-sm text-[#4B5563]">
            Bug reports, feature requests, and general feedback submitted from DottNest.
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadFeedback(page)}
          disabled={loading}
          className="inline-flex h-10 w-fit cursor-pointer items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-bold !text-[#101217] shadow-xs transition hover:border-[#101217]/30 disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[#E5E7EB] bg-white shadow-xs">
        {loading ? (
          <p className="py-10 text-center text-sm text-[#6B7280]">Loading feedback…</p>
        ) : items.length === 0 ? (
          <p className="py-10 text-center text-sm text-[#6B7280]">No feedback submissions yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead className="bg-[#FAFAF8]">
                <tr className="border-b border-[#E5E7EB] font-mono text-[11px] font-bold uppercase tracking-wider text-[#6B7280]">
                  <th className="py-2.5 pl-5 pr-4">Category</th>
                  <th className="px-4 py-2.5">User / Email</th>
                  <th className="px-4 py-2.5">Message</th>
                  <th className="px-4 py-2.5">Page</th>
                  <th className="px-4 py-2.5">Submitted</th>
                  <th className="py-2.5 pl-4 pr-5 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6] tabular-nums">
                {items.map((item) => (
                  <tr key={item.id} className="transition hover:bg-[#FAFAF8]/70">
                    <td className="py-3 pl-5 pr-4">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#101217]">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            item.category === "BUG"
                              ? "bg-red-500"
                              : item.category === "FEATURE"
                                ? "bg-[#5271FF]"
                                : "bg-[#9CA3AF]"
                          }`}
                        />
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-[#101217]">
                      {item.email || "Anonymous"}
                    </td>
                    <td className="max-w-sm whitespace-pre-wrap px-4 py-3 text-xs leading-relaxed text-[#20242C]">
                      {item.message}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#6B7280]">{item.pagePath || "/"}</td>
                    <td className="px-4 py-3 text-xs text-[#4B5563]">
                      {new Date(item.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 pl-4 pr-5 text-right">
                      <select
                        value={item.status}
                        disabled={updatingId === item.id}
                        onChange={(e) => updateStatus(item.id, e.target.value)}
                        className={`h-7 rounded-md border px-2 font-mono text-[11px] font-bold outline-none ${
                          item.status === "RESOLVED"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : item.status === "REVIEWED"
                              ? "border-[#5271FF]/30 bg-[#5271FF]/10 text-[#5271FF]"
                              : "border-amber-200 bg-amber-50 text-amber-800"
                        }`}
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
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E7EB] bg-[#FAFAF8] px-5 py-3 text-xs text-[#4B5563]">
            <span className="font-medium tabular-nums">
              Page <strong className="text-[#101217]">{page}</strong> of{" "}
              <strong className="text-[#101217]">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-7 cursor-pointer items-center rounded-md border border-[#E5E7EB] bg-white px-3 font-semibold !text-[#101217] transition hover:border-[#101217]/30 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex h-7 cursor-pointer items-center rounded-md border border-[#E5E7EB] bg-white px-3 font-semibold !text-[#101217] transition hover:border-[#101217]/30 disabled:cursor-not-allowed disabled:opacity-45"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
