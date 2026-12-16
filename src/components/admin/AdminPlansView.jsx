"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, RefreshCw } from "lucide-react";

export default function AdminPlansView() {
  const [plans, setPlans] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [maxSeats, setMaxSeats] = useState("5");
  const [monthlyUsd, setMonthlyUsd] = useState("29");
  const [monthlyInr, setMonthlyInr] = useState("2499");

  const loadPlans = useCallback(async (page = 1) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/plans?page=${page}&limit=20`, { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to load plans");
      }
      setPlans(json.data.plans || []);
      setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err?.message || "Failed to load plans");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/plans?page=1&limit=20", { cache: "no-store" })
      .then((res) => res.json().then((json) => ({ ok: res.ok, json })))
      .then(({ ok, json }) => {
        if (!active) return;
        if (!ok || !json.ok) {
          setError(json?.error?.message || "Failed to load plans");
        } else {
          setError("");
          setPlans(json.data.plans || []);
          setPagination(json.pagination || { page: 1, totalPages: 1, total: 0 });
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load plans");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreatePlan(e) {
    e.preventDefault();
    setCreating(true);
    setError("");
    try {
      const res = await fetch("/api/admin/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug,
          name,
          maxSeats: Number(maxSeats),
          priceMonthlyUsd: Number(monthlyUsd),
          priceMonthlyInr: Number(monthlyInr),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to create plan");
      }
      setSlug("");
      setName("");
      await loadPlans(1);
    } catch (err) {
      setError(err?.message || "Failed to create plan");
    } finally {
      setCreating(false);
    }
  }

  async function toggleActive(plan) {
    setError("");
    try {
      const res = await fetch("/api/admin/plans", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: plan.id, isActive: !plan.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json?.error?.message || "Failed to update plan");
      }
      setPlans((prev) => prev.map((p) => (p.id === plan.id ? { ...p, isActive: !p.isActive } : p)));
    } catch (err) {
      setError(err?.message || "Failed to update plan");
    }
  }

  return (
    <>
      <div className="dn-admin-head">
        <div>
          <h1>Plans</h1>
          <p>Configure future pricing tiers and seat limits (no public pricing modals are enabled yet).</p>
        </div>
        <button type="button" className="dn-admin-btn" onClick={() => loadPlans(pagination.page)} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error ? <div className="dn-admin-pill dn-pill-danger">{error}</div> : null}

      <section className="dn-admin-card">
        <div className="dn-admin-card-head">
          <h2>Create Plan</h2>
        </div>
        <form className="dn-admin-form-grid" onSubmit={handleCreatePlan}>
          <div className="dn-admin-field">
            <label htmlFor="plan-slug">Slug</label>
            <input
              id="plan-slug"
              className="dn-admin-input"
              required
              placeholder="workshop-team"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
            />
          </div>
          <div className="dn-admin-field">
            <label htmlFor="plan-name">Display Name</label>
            <input
              id="plan-name"
              className="dn-admin-input"
              required
              placeholder="Workshop Team"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="dn-admin-field">
            <label htmlFor="plan-seats">Max Seats</label>
            <input
              id="plan-seats"
              type="number"
              min="1"
              className="dn-admin-input"
              required
              value={maxSeats}
              onChange={(e) => setMaxSeats(e.target.value)}
            />
          </div>
          <div className="dn-admin-field">
            <label htmlFor="plan-usd">Monthly (USD)</label>
            <input
              id="plan-usd"
              type="number"
              min="0"
              className="dn-admin-input"
              required
              value={monthlyUsd}
              onChange={(e) => setMonthlyUsd(e.target.value)}
            />
          </div>
          <div className="dn-admin-field">
            <label htmlFor="plan-inr">Monthly (INR)</label>
            <input
              id="plan-inr"
              type="number"
              min="0"
              className="dn-admin-input"
              required
              value={monthlyInr}
              onChange={(e) => setMonthlyInr(e.target.value)}
            />
          </div>
          <button type="submit" className="dn-admin-btn dn-admin-btn-primary" disabled={creating}>
            <Plus size={16} /> {creating ? "Creating..." : "Add Plan"}
          </button>
        </form>
      </section>

      <section className="dn-admin-card">
        <div className="dn-admin-table-wrap">
          <table className="dn-admin-table">
            <thead>
              <tr>
                <th>Plan</th>
                <th>Slug</th>
                <th>Max Seats</th>
                <th>Monthly USD</th>
                <th>Monthly INR</th>
                <th>Subscriptions</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {plans.map((p) => (
                <tr key={p.id}>
                  <td>
                    <strong>{p.name}</strong>
                    {p.description ? (
                      <div style={{ fontSize: "0.8rem", color: "#696259" }}>{p.description}</div>
                    ) : null}
                  </td>
                  <td>
                    <code>{p.slug}</code>
                  </td>
                  <td>{p.maxSeats}</td>
                  <td>${p.priceMonthlyUsd}</td>
                  <td>₹{p.priceMonthlyInr}</td>
                  <td>{p._count?.subscriptions ?? 0}</td>
                  <td>
                    <span className={`dn-admin-pill ${p.isActive ? "dn-pill-active" : "dn-pill-muted"}`}>
                      {p.isActive ? "Active" : "Archived"}
                    </span>
                  </td>
                  <td>
                    <button type="button" className="dn-admin-btn" onClick={() => toggleActive(p)}>
                      {p.isActive ? "Disable" : "Enable"}
                    </button>
                  </td>
                </tr>
              ))}
              {!loading && !plans.length ? (
                <tr>
                  <td colSpan={8} style={{ color: "#696259" }}>
                    No plans configured.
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
