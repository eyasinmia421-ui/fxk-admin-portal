import React, { useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { Ban, CheckCircle2, History, RotateCcw, ShieldOff, Smartphone, X } from "lucide-react";
import { callCloudFunction } from "../services/firebaseClient";
import {
  computeEffectiveStatus,
  durationLabel,
  formatTimestamp,
  type LicenseDoc,
  type LoginHistoryDoc,
} from "../types/admin";

interface MembersDevicesProps {
  user: User;
  licenses: LicenseDoc[];
  history: LoginHistoryDoc[];
  onNotify: (msg: string, isError?: boolean) => void;
}

export const MembersDevices: React.FC<MembersDevicesProps> = ({
  user,
  licenses,
  history,
  onNotify,
}) => {
  const [selectedLicenseId, setSelectedLicenseId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const memberRecords = useMemo(
    () => licenses.filter((l) => Boolean(l.boundDeviceId) || l.status !== "unused"),
    [licenses]
  );

  const keyHistory = useMemo(
    () => (selectedLicenseId ? history.filter((h) => h.licenseId === selectedLicenseId) : []),
    [history, selectedLicenseId]
  );

  const applyAction = async (
    lic: LicenseDoc,
    action: "ACTIVATE" | "BLOCK" | "RESET_BINDING" | "REVOKE"
  ) => {
    if (
      action !== "ACTIVATE" &&
      !window.confirm(`Confirm ${action.replace("_", " ")} for ${lic.maskedKey}?`)
    ) {
      return;
    }
    setBusyId(lic.id);
    try {
      await callCloudFunction(user, "adminLicenseAction", { licenseId: lic.id, action });
      onNotify(`${action} applied to ${lic.maskedKey}.`);
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : "Action failed.", true);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="fxk-card" style={{ padding: 18 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
        <Smartphone size={18} color="#00f0ff" />
        <h2 className="font-display" style={{ margin: 0, fontSize: 16, color: "#00f0ff" }}>
          MEMBERS &amp; REGISTERED DEVICES
        </h2>
        <span style={{ fontSize: 12, color: "#8aa4b8", marginLeft: "auto" }}>
          1 License Key = 1 Bound Device
        </span>
      </div>

      <div className="fxk-table-wrap">
        <table className="fxk-table">
          <thead>
            <tr>
              <th>Key / Plan</th>
              <th>Status</th>
              <th>Device Binding</th>
              <th>Device ID</th>
              <th>Expires</th>
              <th>Last Login</th>
              <th style={{ textAlign: "right" }}>Controls</th>
            </tr>
          </thead>
          <tbody>
            {memberRecords.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: "center", color: "#8aa4b8", padding: 24 }}>
                  No activated members or registered devices yet.
                </td>
              </tr>
            ) : (
              memberRecords.map((lic) => {
                const eff = computeEffectiveStatus(lic);
                const isBusy = busyId === lic.id;
                const isBound = Boolean(lic.boundDeviceId);
                return (
                  <tr key={lic.id}>
                    <td>
                      <div className="font-mono" style={{ color: "#00f0ff", fontWeight: 700 }}>
                        {lic.maskedKey}
                      </div>
                      <div style={{ fontSize: 11, color: "#8aa4b8" }}>
                        {durationLabel(lic.durationType)}
                      </div>
                    </td>
                    <td>
                      <span className={`fxk-badge badge-${eff}`}>{eff}</span>
                    </td>
                    <td>
                      <span className={`fxk-badge ${isBound ? "badge-active" : "badge-reset"}`}>
                        {isBound ? "Bound" : "Unbound"}
                      </span>
                    </td>
                    <td className="font-mono" style={{ fontSize: 12 }}>
                      {lic.boundDeviceId || "—"}
                    </td>
                    <td>
                      {lic.durationType === "LIFETIME" ? "Never" : formatTimestamp(lic.expiresAt)}
                    </td>
                    <td>{formatTimestamp(lic.lastLoginAt)}</td>
                    <td>
                      <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="fxk-btn fxk-btn-ghost fxk-btn-sm"
                          title="Login History"
                          onClick={() => setSelectedLicenseId(lic.id)}
                        >
                          <History size={14} />
                        </button>
                        {eff === "blocked" ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            className="fxk-btn fxk-btn-emerald fxk-btn-sm"
                            title="Activate"
                            onClick={() => applyAction(lic, "ACTIVATE")}
                          >
                            <CheckCircle2 size={14} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            className="fxk-btn fxk-btn-amber fxk-btn-sm"
                            title="Block"
                            onClick={() => applyAction(lic, "BLOCK")}
                          >
                            <Ban size={14} />
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy || !isBound}
                          className="fxk-btn fxk-btn-ghost fxk-btn-sm"
                          title="Reset Device Binding"
                          onClick={() => applyAction(lic, "RESET_BINDING")}
                        >
                          <RotateCcw size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || eff === "revoked"}
                          className="fxk-btn fxk-btn-danger fxk-btn-sm"
                          title="Revoke"
                          onClick={() => applyAction(lic, "REVOKE")}
                        >
                          <ShieldOff size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {selectedLicenseId && (
        <div className="fxk-modal-backdrop" onClick={() => setSelectedLicenseId(null)}>
          <div className="fxk-card fxk-card-glow fxk-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 className="font-display" style={{ margin: 0, color: "#00f0ff", fontSize: 15 }}>
                DEVICE LOGIN HISTORY
              </h3>
              <button
                type="button"
                className="fxk-btn fxk-btn-ghost fxk-btn-sm"
                onClick={() => setSelectedLicenseId(null)}
              >
                <X size={16} />
              </button>
            </div>
            {keyHistory.length === 0 ? (
              <p style={{ color: "#8aa4b8", fontSize: 13 }}>No events logged for this license yet.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {keyHistory.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      padding: 10,
                      borderRadius: 10,
                      background: "#04070c",
                      border: "1px solid #1c2c40",
                      fontSize: 12,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                      <strong style={{ color: item.outcome === "SUCCESS" ? "#00e676" : "#ff3b5c" }}>
                        {item.eventType} ({item.outcome})
                      </strong>
                      <span style={{ color: "#8aa4b8" }}>{formatTimestamp(item.createdAt)}</span>
                    </div>
                    <div style={{ color: "#f0faff", marginTop: 4 }}>{item.reason}</div>
                    <div className="font-mono" style={{ color: "#53697d", marginTop: 4 }}>
                      Device: {item.installationId || "—"}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
