import React from "react";
import { Activity, ArrowRight, DollarSign, KeyRound, Plus, ShieldCheck, Smartphone } from "lucide-react";
import {
  computeEffectiveStatus,
  durationLabel,
  formatTimestamp,
  type LicenseDoc,
  type LoginHistoryDoc,
  type SaleDoc,
} from "../types/admin";

interface DashboardHomeProps {
  licenses: LicenseDoc[];
  sales: SaleDoc[];
  history: LoginHistoryDoc[];
  onGenerateKey: () => void;
  onNavigate: (tab: "keys" | "members" | "sales" | "payments" | "history") => void;
}

export const DashboardHome: React.FC<DashboardHomeProps> = ({
  licenses,
  sales,
  history,
  onGenerateKey,
  onNavigate,
}) => {
  let active = 0;
  let unused = 0;
  let expired = 0;
  let blockedOrRevoked = 0;
  let devices = 0;

  for (const lic of licenses) {
    const eff = computeEffectiveStatus(lic);
    if (eff === "active") active++;
    else if (eff === "unused") unused++;
    else if (eff === "expired") expired++;
    else if (eff === "blocked" || eff === "revoked") blockedOrRevoked++;
    if (lic.boundDeviceId) devices++;
  }

  const paidRevenue = sales
    .filter((s) => s.paymentStatus === "paid")
    .reduce((sum, s) => sum + Number(s.amountUsd || 0), 0);

  const recentKeys = licenses.slice(0, 5);
  const recentLogs = history.slice(0, 5);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div
        className="fxk-card fxk-card-glow"
        style={{
          padding: 20,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 14,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
            <ShieldCheck size={18} color="#00f0ff" />
            <span className="font-display" style={{ fontSize: 15, color: "#00f0ff" }}>
              FAHIM X KING COMMAND CENTER
            </span>
          </div>
          <p style={{ margin: 0, fontSize: 13, color: "#8aa4b8", lineHeight: 1.55, maxWidth: 620 }}>
            Real-time statistics loaded directly from Firestore. All license generation, blocking,
            revoking, and device resets execute securely via Firebase Cloud Functions.
          </p>
        </div>

        <button
          type="button"
          className="fxk-btn fxk-btn-primary"
          style={{ padding: "12px 20px", fontSize: 14 }}
          onClick={onGenerateKey}
        >
          <Plus size={17} /> GENERATE NEW KEY
        </button>
      </div>

      <div className="fxk-stats-grid">
        <StatCard label="Total Keys" value={String(licenses.length)} accent="#00f0ff" />
        <StatCard label="Active Keys" value={String(active)} accent="#00e676" />
        <StatCard label="Unused Keys" value={String(unused)} accent="#67f7ff" />
        <StatCard label="Expired Keys" value={String(expired)} accent="#ffb300" />
        <StatCard label="Blocked / Revoked" value={String(blockedOrRevoked)} accent="#ff3b5c" />
        <StatCard label="Registered Devices" value={String(devices)} accent="#00f0ff" />
        <StatCard label="Paid Revenue (USD)" value={`$${paidRevenue.toFixed(2)}`} accent="#00e676" />
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
          gap: 16,
        }}
      >
        <div className="fxk-card" style={{ padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <KeyRound size={16} color="#00f0ff" />
              <h3 className="font-display" style={{ margin: 0, fontSize: 14, color: "#f0faff" }}>
                LATEST LICENSE KEYS
              </h3>
            </div>
            <button
              type="button"
              className="fxk-btn fxk-btn-ghost fxk-btn-sm"
              onClick={() => onNavigate("keys")}
            >
              Manage <ArrowRight size={13} />
            </button>
          </div>
          {recentKeys.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: "#8aa4b8" }}>
              No license keys generated yet. Click <strong>GENERATE NEW KEY</strong> to create your first key.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recentKeys.map((lic) => {
                const eff = computeEffectiveStatus(lic);
                return (
                  <div
                    key={lic.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 8,
                      padding: "10px 12px",
                      borderRadius: 10,
                      background: "#05080d",
                      border: "1px solid #1c2c40",
                    }}
                  >
                    <div>
                      <div className="font-mono" style={{ color: "#00f0ff", fontSize: 13, fontWeight: 700 }}>
                        {lic.maskedKey}
                      </div>
                      <div style={{ fontSize: 11, color: "#8aa4b8" }}>
                        {durationLabel(lic.durationType)} • {lic.boundDeviceId ? "Device Bound" : "Unbound"}
                      </div>
                    </div>
                    <span className={`fxk-badge badge-${eff}`}>{eff}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="fxk-card" style={{ padding: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <Activity size={16} color="#00f0ff" />
              <h3 className="font-display" style={{ margin: 0, fontSize: 14, color: "#f0faff" }}>
                RECENT LOGIN EVENTS
              </h3>
            </div>
            <button
              type="button"
              className="fxk-btn fxk-btn-ghost fxk-btn-sm"
              onClick={() => onNavigate("history")}
            >
              View All <ArrowRight size={13} />
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <p style={{ margin: 0, fontSize: 13, color: "#8aa4b8" }}>
              No login or admin events recorded yet.
            </p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {recentLogs.map((ev) => (
                <div
                  key={ev.id}
                  style={{
                    padding: "10px 12px",
                    borderRadius: 10,
                    background: "#05080d",
                    border: "1px solid #1c2c40",
                    fontSize: 12,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <strong style={{ color: ev.outcome === "SUCCESS" ? "#00e676" : "#ff3b5c" }}>
                      {ev.eventType}
                    </strong>
                    <span style={{ color: "#8aa4b8", fontSize: 11 }}>{formatTimestamp(ev.createdAt)}</span>
                  </div>
                  <div style={{ color: "#f0faff", marginTop: 4 }}>{ev.reason}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: 12,
        }}
      >
        <QuickTile
          icon={<Smartphone size={18} color="#00f0ff" />}
          title="Members & Devices"
          desc="Inspect bound installation IDs and reset devices."
          onClick={() => onNavigate("members")}
        />
        <QuickTile
          icon={<DollarSign size={18} color="#00e676" />}
          title="Direct Sales & Payments"
          desc="Log direct customer sales and inspect payment history."
          onClick={() => onNavigate("payments")}
        />
      </div>
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string; accent: string }> = ({
  label,
  value,
  accent,
}) => (
  <div className="fxk-card" style={{ padding: 15 }}>
    <div style={{ fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>{label}</div>
    <div className="font-display" style={{ fontSize: 24, color: accent }}>
      {value}
    </div>
  </div>
);

const QuickTile: React.FC<{
  icon: React.ReactNode;
  title: string;
  desc: string;
  onClick: () => void;
}> = ({ icon, title, desc, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="fxk-card"
    style={{
      padding: 16,
      textAlign: "left",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 12,
    }}
  >
    <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
      <div style={{ marginTop: 2 }}>{icon}</div>
      <div>
        <div style={{ fontWeight: 700, color: "#f0faff", fontSize: 14 }}>{title}</div>
        <div style={{ fontSize: 12, color: "#8aa4b8", marginTop: 3 }}>{desc}</div>
      </div>
    </div>
    <ArrowRight size={16} color="#00f0ff" />
  </button>
);
