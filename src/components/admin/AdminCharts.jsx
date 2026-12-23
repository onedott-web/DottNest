"use client";

import { useState } from "react";

export function formatDuration(totalSeconds = 0) {
  const sec = Math.max(0, Math.round(Number(totalSeconds) || 0));
  if (sec < 60) return `${sec}s`;
  const mins = Math.floor(sec / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return remMins ? `${hrs}h ${remMins}m` : `${hrs}h`;
}

export function getUserInitials(name = "", email = "") {
  const src = (name || email || "U").trim();
  const parts = src.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

export function DailyUsageChart({ data = [], showLogins = true }) {
  const [selectedIdx, setSelectedIdx] = useState(null);

  if (!data.length) {
    return <div style={{ padding: "28px 0", color: "#4b5563", fontSize: "0.875rem" }}>No usage data yet.</div>;
  }

  const width = 680;
  const height = 228;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const maxMinutes = Math.max(10, ...data.map((d) => d.activeMinutes || 0));
  const stepX = plotW / data.length;
  const barW = Math.max(10, Math.min(28, stepX * 0.56));

  const maxLogins = Math.max(1, ...data.map((d) => d.logins || 0));
  const linePoints = showLogins
    ? data
        .map((d, i) => {
          const x = padL + i * stepX + stepX / 2;
          const y = padT + plotH - ((d.logins || 0) / maxLogins) * (plotH * 0.85);
          return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ")
    : "";

  const activePoint = selectedIdx !== null ? data[selectedIdx] : data[data.length - 1];

  return (
    <div className="dn-chart-box">
      <div className="dn-chart-legend">
        <span>
          <i className="dn-dot dn-dot-orange" /> Active minutes
        </span>
        {showLogins ? (
          <span>
            <i className="dn-dot dn-dot-carbon" /> Logins
          </span>
        ) : null}
        {activePoint ? (
          <span className="dn-chart-readout">
            <strong>{activePoint.label}</strong>: {activePoint.activeMinutes}m · {activePoint.sessions} sessions
            {showLogins ? ` · ${activePoint.logins} logins` : ""}
          </span>
        ) : null}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="dn-chart-svg" role="img" aria-label="14-day usage chart">
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padT + plotH - ratio * plotH;
          const val = Math.round(maxMinutes * ratio);
          return (
            <g key={ratio}>
              <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#e5e7eb" strokeWidth="1" />
              <text x={padL - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#4b5563" fontFamily="monospace">
                {val}m
              </text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const xCenter = padL + i * stepX + stepX / 2;
          const barH = Math.max(3, ((d.activeMinutes || 0) / maxMinutes) * plotH);
          const barX = xCenter - barW / 2;
          const barY = padT + plotH - barH;
          const isSelected = selectedIdx === i;

          return (
            <g
              key={d.date}
              onMouseEnter={() => setSelectedIdx(i)}
              onClick={() => setSelectedIdx(i)}
              onMouseLeave={() => setSelectedIdx(null)}
              style={{ cursor: "pointer" }}
            >
              <rect
                x={padL + i * stepX}
                y={padT}
                width={stepX}
                height={plotH}
                fill={isSelected ? "rgba(251, 97, 7, 0.06)" : "transparent"}
              />
              <rect
                x={barX}
                y={barY}
                width={barW}
                height={barH}
                rx="5"
                fill={isSelected ? "#ff7426" : "#fb6107"}
                opacity={d.activeMinutes > 0 ? 0.92 : 0.22}
              />
              {i % 2 === 0 || isSelected ? (
                <text
                  x={xCenter}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight={isSelected ? "700" : "400"}
                  fill={isSelected ? "#101217" : "#4b5563"}
                >
                  {d.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {showLogins && linePoints ? (
          <>
            <polyline fill="none" stroke="#101217" strokeWidth="2.2" strokeLinejoin="round" points={linePoints} />
            {data.map((d, i) => {
              const x = padL + i * stepX + stepX / 2;
              const y = padT + plotH - ((d.logins || 0) / maxLogins) * (plotH * 0.85);
              return (
                <circle
                  key={`pt-${d.date}`}
                  cx={x}
                  cy={y}
                  r={selectedIdx === i ? 4.8 : 3.2}
                  fill="#101217"
                  stroke="#ffffff"
                  strokeWidth="1.2"
                />
              );
            })}
          </>
        ) : null}
      </svg>
    </div>
  );
}

export function ProviderBreakdown({ items = [] }) {
  const total = items.reduce((sum, item) => sum + item.count, 0);
  if (!total) {
    return <div style={{ color: "#4b5563", fontSize: "0.875rem" }}>No users yet.</div>;
  }

  const googleCount = items.find((i) => i.provider === "google")?.count || 0;
  const googlePct = total ? Math.round((googleCount / total) * 100) : 0;
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  const googleDash = (googlePct / 100) * circumference;

  return (
    <div className="dn-provider-donut-wrap">
      <svg viewBox="0 0 120 120" className="dn-provider-donut" role="img" aria-label="Auth provider split">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#101217" strokeWidth="13" />
        {googlePct > 0 ? (
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            stroke="#fb6107"
            strokeWidth="13"
            strokeDasharray={`${googleDash} ${circumference}`}
            strokeLinecap="round"
            transform="rotate(-90 60 60)"
          />
        ) : null}
        <text x="60" y="57" textAnchor="middle" fontSize="18" fontWeight="800" fill="#101217">
          {total}
        </text>
        <text x="60" y="73" textAnchor="middle" fontSize="9.5" fill="#4b5563">
          Total users
        </text>
      </svg>

      <div className="dn-provider-list">
        {items.map((item) => {
          const pct = Math.round((item.count / total) * 100);
          const isGoogle = item.provider === "google";
          return (
            <div key={item.provider} className="dn-provider-row">
              <div className="dn-provider-meta">
                <strong style={{ textTransform: "capitalize", color: "#101217" }}>{item.provider}</strong>
                <span style={{ color: "#4b5563", fontVariantNumeric: "tabular-nums" }}>
                  {item.count} ({pct}%)
                </span>
              </div>
              <div className="dn-provider-track">
                <div
                  className="dn-provider-fill"
                  style={{
                    width: `${pct}%`,
                    background: isGoogle ? "#fb6107" : "#101217",
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
