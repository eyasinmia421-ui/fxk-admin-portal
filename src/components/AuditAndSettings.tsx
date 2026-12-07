import React, { useState } from "react";
import { doc, serverTimestamp, setDoc } from "firebase/firestore";
import { Activity, Layers, Settings } from "lucide-react";
import { db } from "../services/firebaseClient";
import { formatTimestamp, type AppSettingsDoc, type LoginHistoryDoc } from "../types/admin";

export const LoginHistoryView: React.FC<{ history: LoginHistoryDoc[] }> = ({ history }) => (
  <div className="fxk-card" style={{ padding: 18 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
      <Activity size={18} color="#00f0ff" />
      <h2 className="font-display" style={{ margin: 0, fontSize: 16, color: "#00f0ff" }}>
        LOGIN &amp; SECURITY AUDIT HISTORY
      </h2>
    </div>
    <div className="fxk-table-wrap">
      <table className="fxk-table">
        <thead>
          <tr>
            <th>Event</th>
            <th>Outcome</th>
            <th>Masked Key</th>
            <th>Device ID</th>
            <th>Details</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {history.length === 0 ? (
            <tr>
              <td colSpan={6} style={{ textAlign: "center", color: "#8aa4b8", padding: 24 }}>
                No login audit records yet.
              </td>
            </tr>
          ) : (
            history.map((item) => (
              <tr key={item.id}>
                <td className="font-mono" style={{ fontSize: 12 }}>
                  {item.eventType}
                </td>
                <td>
                  <span
                    className={`fxk-badge ${item.outcome === "SUCCESS" ? "badge-active" : "badge-blocked"}`}
                  >
                    {item.outcome}
                  </span>
                </td>
                <td className="font-mono" style={{ color: "#00f0ff" }}>
                  {item.maskedKey || "—"}
                </td>
                <td className="font-mono" style={{ fontSize: 12 }}>
                  {item.installationId || "—"}
                </td>
                <td>{item.reason}</td>
                <td>{formatTimestamp(item.createdAt)}</td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

interface SettingsViewProps {
  settings: AppSettingsDoc;
  onNotify: (msg: string, isError?: boolean) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ settings, onNotify }) => {
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [minVersionCode, setMinVersionCode] = useState(settings.minSupportedVersionCode);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!db) return;
    setSaving(true);
    try {
      await setDoc(doc(db, "app_settings", "public_config"), {
        appName: "FAHIM X KING",
        developer: "FAHIM",
        maintenanceMode,
        minSupportedVersionCode: Math.max(1, Number(minVersionCode) || 1),
        updatedAt: serverTimestamp(),
      });
      onNotify("App settings saved to Firestore.");
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : "Failed to save settings.", true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 680 }}>
      <form onSubmit={handleSave} className="fxk-card fxk-card-glow" style={{ padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
          <Settings size={18} color="#00f0ff" />
          <h2 className="font-display" style={{ margin: 0, fontSize: 16, color: "#00f0ff" }}>
            APP CONFIGURATION
          </h2>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <label style={{ display: "flex", alignItems: "center", gap: 10, cursor: "pointer" }}>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
            />
            <span>Enable Maintenance Mode Notice</span>
          </label>

          <div>
            <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
              Minimum Supported Android Version Code
            </label>
            <input
              type="number"
              min={1}
              className="fxk-input"
              value={minVersionCode}
              onChange={(e) => setMinVersionCode(Number(e.target.value) || 1)}
            />
          </div>

          <button type="submit" className="fxk-btn fxk-btn-primary" disabled={saving}>
            {saving ? "Saving..." : "Save Configuration"}
          </button>
        </div>
      </form>

      <div className="fxk-card" style={{ padding: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <Layers size={18} color="#00f0ff" />
          <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: "#00f0ff" }}>
            FUTURE EXPANSION MODULES (OPTIONAL)
          </h3>
        </div>
        <p style={{ margin: 0, fontSize: 13, color: "#8aa4b8", lineHeight: 1.6 }}>
          TypeScript interfaces for <strong style={{ color: "#f0faff" }}>Resellers</strong>,{" "}
          <strong style={{ color: "#f0faff" }}>Commissions</strong>, and{" "}
          <strong style={{ color: "#f0faff" }}>Withdrawal Requests</strong> are documented in{" "}
          <code>src/types/admin.ts</code> for future expansion. They are optional and disabled in active
          workflows so your current owner-direct operation stays fast and simple.
        </p>
      </div>
    </div>
  );
};
