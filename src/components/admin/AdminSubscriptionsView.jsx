"use client";

import { useCallback, useEffect, useState } from "react";
import { MailPlus, RefreshCw, ShieldCheck, XCircle } from "lucide-react";

export default function AdminSubscriptionsView() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [ownerEmail, setOwnerEmail] = useState("");
  const [planCode, setPlanCode] = useState("studio");
  const [selectedSubId, setSelectedSubId] = useState("");
  const [invitedGmail, setInvitedGmail] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [subRes, invRes] = await Promise.all([
        fetch("/api/admin/subscriptions?page=1&limit=25", { cache: "no-store" }),
        fetch("/api/admin/invites?page=1&limit=25", { cache: "no-store" }),
      ]);
      const [subJson, invJson] = await Promise.all([subRes.json(), invRes.json()]);
      if (!subRes.ok || !subJson.ok) throw new Error(subJson?.error?.message || "Failed to load subscriptions");
      if (!invRes.ok || !invJson.ok) throw new Error(invJson?.error?.message || "Failed to load invites");

      const subs = subJson.data.subscriptions || [];
      setSubscriptions(subs);
      setInvites(invJson.data.invites || []);
      if (subs.length && !selectedSubId) {
        setSelectedSubId(subs[0].id);
      }
    } catch (err) {
      setError(err?.message || "Failed to load subscription data");
    } finally {
      setLoading(false);
    }
  }, [selectedSubId]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/subscriptions?page=1&limit=25", { cache: "no-store" }).then((r) =>
        r.json().then((j) => ({ ok: r.ok, json: j }))
      ),
      fetch("/api/admin/invites?page=1&limit=25", { cache: "no-store" }).then((r) =>
        r.json().then((j) => ({ ok: r.ok, json: j }))
      ),
    ])
      .then(([subRes, invRes]) => {
        if (!active) return;
        if (!subRes.ok || !subRes.json.ok) {
          setError(subRes.json?.error?.message || "Failed to load subscriptions");
          return;
        }
        if (!invRes.ok || !invRes.json.ok) {
          setError(invRes.json?.error?.message || "Failed to load invites");
          return;
        }
        const subs = subRes.json.data.subscriptions || [];
        setError("");
        setSubscriptions(subs);
        setInvites(invRes.json.data.invites || []);
        if (subs.length) {
          setSelectedSubId((prev) => prev || subs[0].id);
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || "Failed to load subscription data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleCreateSubscription(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/admin/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ownerEmail, planCode }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message || "Failed to assign subscription");
      setOwnerEmail("");
      setSelectedSubId(json.data.subscription.id);
      await loadData();
    } catch (err) {
      setError(err?.message || "Failed to assign subscription");
    }
  }

  async function handleInviteGmail(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch("/api/admin/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscriptionId: selectedSubId, invitedEmail: invitedGmail }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message || "Failed to invite Gmail");
      setInvitedGmail("");
      await loadData();
    } catch (err) {
      setError(err?.message || "Failed to invite Gmail");
    }
  }

  async function updateInvite(id, action) {
    setError("");
    try {
      const res = await fetch("/api/admin/invites", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json?.error?.message || "Invite update failed");
      await loadData();
    } catch (err) {
      setError(err?.message || "Invite update failed");
    }
  }

  return (
    <>
      <div className="dn-admin-head">
        <div>
          <h1>Subscriptions &amp; Gmail Seats</h1>
          <p>Assign plan access to an owner and grant verified @gmail.com team seats.</p>
        </div>
        <button type="button" className="dn-admin-btn" onClick={loadData} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {error ? <div className="dn-admin-pill dn-pill-danger">{error}</div> : null}

      <section className="dn-admin-card">
        <div className="dn-admin-card-head">
          <h2>Assign Subscription to User</h2>
        </div>
        <form className="dn-admin-form-grid" onSubmit={handleCreateSubscription}>
          <div className="dn-admin-field">
            <label htmlFor="sub-owner-email">Owner Email (must have signed up)</label>
            <input
              id="sub-owner-email"
              type="email"
              className="dn-admin-input"
              required
              placeholder="owner@gmail.com"
              value={ownerEmail}
              onChange={(e) => setOwnerEmail(e.target.value)}
            />
          </div>
          <div className="dn-admin-field">
            <label htmlFor="sub-plan-code">Plan Code</label>
            <select
              id="sub-plan-code"
              className="dn-admin-select"
              value={planCode}
              onChange={(e) => setPlanCode(e.target.value)}
            >
              <option value="free">free (1 seat)</option>
              <option value="pro">pro (1 seat)</option>
              <option value="studio">studio (5 seats)</option>
            </select>
          </div>
          <button type="submit" className="dn-admin-btn dn-admin-btn-primary">
            Assign Subscription
          </button>
        </form>
      </section>

      <section className="dn-admin-card">
        <div className="dn-admin-card-head">
          <h2>Add Shared Gmail Seat</h2>
        </div>
        <form className="dn-admin-form-grid" onSubmit={handleInviteGmail}>
          <div className="dn-admin-field">
            <label htmlFor="invite-sub">Subscription</label>
            <select
              id="invite-sub"
              className="dn-admin-select"
              required
              value={selectedSubId}
              onChange={(e) => setSelectedSubId(e.target.value)}
            >
              {!subscriptions.length ? <option value="">No subscriptions yet</option> : null}
              {subscriptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.owner?.email} — {s.plan?.name} ({s.status})
                </option>
              ))}
            </select>
          </div>
          <div className="dn-admin-field">
            <label htmlFor="invite-gmail">Member Gmail Address</label>
            <input
              id="invite-gmail"
              type="email"
              className="dn-admin-input"
              required
              placeholder="teammate@gmail.com"
              value={invitedGmail}
              onChange={(e) => setInvitedGmail(e.target.value)}
            />
          </div>
          <button type="submit" className="dn-admin-btn dn-admin-btn-primary" disabled={!selectedSubId}>
            <MailPlus size={16} /> Invite Gmail
          </button>
        </form>
      </section>

      <section className="dn-admin-card">
        <div className="dn-admin-card-head">
          <h2>Shared Gmail Seat Invites</h2>
        </div>
        <div className="dn-admin-table-wrap">
          <table className="dn-admin-table">
            <thead>
              <tr>
                <th>Invited Gmail</th>
                <th>Plan Owner</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {invites.map((inv) => (
                <tr key={inv.id}>
                  <td>
                    <strong>{inv.invitedEmail}</strong>
                    {inv.acceptedBy?.fullName ? (
                      <div style={{ fontSize: "0.8rem", color: "#696259" }}>{inv.acceptedBy.fullName}</div>
                    ) : null}
                  </td>
                  <td>{inv.subscription?.owner?.email || "—"}</td>
                  <td>{inv.subscription?.plan?.name || "—"}</td>
                  <td>
                    <span
                      className={`dn-admin-pill ${
                        inv.status === "VERIFIED"
                          ? "dn-pill-active"
                          : inv.status === "REVOKED" || inv.status === "EXPIRED"
                            ? "dn-pill-danger"
                            : "dn-pill-warn"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      {inv.status !== "VERIFIED" ? (
                        <button type="button" className="dn-admin-btn" onClick={() => updateInvite(inv.id, "VERIFY")}>
                          <ShieldCheck size={14} /> Verify
                        </button>
                      ) : null}
                      {inv.status !== "REVOKED" ? (
                        <button type="button" className="dn-admin-btn" onClick={() => updateInvite(inv.id, "REVOKE")}>
                          <XCircle size={14} /> Revoke
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
              {!loading && !invites.length ? (
                <tr>
                  <td colSpan={5} style={{ color: "#696259" }}>
                    No shared seat invites created yet.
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
