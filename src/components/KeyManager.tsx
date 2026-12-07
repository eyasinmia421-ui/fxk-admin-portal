import React, { useMemo, useState } from "react";
import type { User } from "firebase/auth";
import {
  Ban,
  CheckCircle2,
  Copy,
  Eye,
  KeyRound,
  Plus,
  RotateCcw,
  Search,
  ShieldOff,
  Trash2,
  X,
} from "lucide-react";
import { callCloudFunction } from "../services/firebaseClient";
import {
  computeEffectiveStatus,
  durationLabel,
  formatTimestamp,
  type DurationType,
  type GeneratedKeyResult,
  type LicenseDoc,
} from "../types/admin";

interface KeyManagerProps {
  user: User;
  licenses: LicenseDoc[];
  onNotify: (msg: string, isError?: boolean) => void;
}

export const KeyManager: React.FC<KeyManagerProps> = ({ user, licenses, onNotify }) => {
  const [durationType, setDurationType] = useState<DurationType>("30_DAYS");
  const [count, setCount] = useState(1);
  const [notes, setNotes] = useState("");
  const [generating, setGenerating] = useState(false);
  const [generatedKeys, setGeneratedKeys] = useState<GeneratedKeyResult[] | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedLicense, setSelectedLicense] = useState<LicenseDoc | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    lic: LicenseDoc;
    action: "BLOCK" | "REVOKE" | "RESET_BINDING" | "DELETE";
    label: string;
  } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return licenses.filter((lic) => {
      const eff = computeEffectiveStatus(lic);
      if (statusFilter !== "all" && eff !== statusFilter) return false;
      if (!q) return true;
      return (
        lic.maskedKey.toLowerCase().includes(q) ||
        lic.id.toLowerCase().includes(q) ||
        (lic.boundDeviceId || "").toLowerCase().includes(q) ||
        (lic.notes || "").toLowerCase().includes(q)
      );
    });
  }, [licenses, search, statusFilter]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await callCloudFunction<{ ok: boolean; keys: GeneratedKeyResult[] }>(
        user,
        "generateLicenseKeys",
        { durationType, count, notes }
      );
      setGeneratedKeys(res.keys);
      setNotes("");
      onNotify(`Generated ${res.keys.length} ${durationLabel(durationType)} key(s).`);
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : "Failed to generate keys.", true);
    } finally {
      setGenerating(false);
    }
  };

  const executeAction = async (
    lic: LicenseDoc,
    action: "ACTIVATE" | "BLOCK" | "REVOKE" | "RESET_BINDING" | "DELETE"
  ) => {
    setBusyId(lic.id);
    try {
      await callCloudFunction(user, "adminLicenseAction", { licenseId: lic.id, action });
      onNotify(`Action ${action} applied to ${lic.maskedKey}.`);
      setConfirmAction(null);
      if (action === "DELETE" && selectedLicense?.id === lic.id) {
        setSelectedLicense(null);
      }
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : `Action ${action} failed.`, true);
    } finally {
      setBusyId(null);
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify("Copied to clipboard.");
    } catch {
      onNotify("Clipboard permission denied. Copy manually.", true);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <form
        id="fxk-generate-key-form"
        onSubmit={handleGenerate}
        className="fxk-card fxk-card-glow"
        style={{ padding: 18 }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
          <KeyRound size={18} color="#00f0ff" />
          <h2 className="font-display" style={{ margin: 0, fontSize: 16, color: "#00f0ff" }}>
            GENERATE LICENSE KEYS
          </h2>
          <span style={{ fontSize: 11, color: "#8aa4b8", marginLeft: "auto" }}>
            Server HMAC-SHA256 hashed
          </span>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: 12,
            alignItems: "end",
          }}
        >
          <div>
            <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
              Duration Plan
            </label>
            <select
              className="fxk-input"
              value={durationType}
              onChange={(e) => setDurationType(e.target.value as DurationType)}
            >
              <option value="1_DAY">1 DAY</option>
              <option value="7_DAYS">7 DAYS</option>
              <option value="30_DAYS">30 DAYS</option>
              <option value="90_DAYS">90 DAYS</option>
              <option value="LIFETIME">LIFETIME</option>
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
              Number of Keys (1–50)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              className="fxk-input"
              value={count}
              onChange={(e) => setCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
              Customer Note (Optional)
            </label>
            <input
              type="text"
              maxLength={300}
              className="fxk-input"
              placeholder="e.g., Buyer @telegram"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <button type="submit" className="fxk-btn fxk-btn-primary" disabled={generating}>
            <Plus size={16} />
            {generating ? "Generating..." : "GENERATE KEYS"}
          </button>
        </div>
      </form>

      <div className="fxk-card" style={{ padding: 16 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 10,
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 14,
          }}
        >
          <div style={{ position: "relative", flex: "1 1 240px", maxWidth: 400 }}>
            <Search
              size={15}
              color="#53697d"
              style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
            />
            <input
              className="fxk-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search key, ID, device ID, notes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
            {["all", "unused", "active", "expired", "blocked", "revoked"].map((st) => (
              <button
                key={st}
                type="button"
                className={`fxk-btn fxk-btn-sm ${statusFilter === st ? "fxk-btn-primary" : "fxk-btn-ghost"}`}
                style={{ textTransform: "uppercase" }}
                onClick={() => setStatusFilter(st)}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        <div className="fxk-table-wrap">
          <table className="fxk-table">
            <thead>
              <tr>
                <th>Masked Key</th>
                <th>Plan</th>
                <th>Status</th>
                <th>Bound Device</th>
                <th>Expires</th>
                <th style={{ textAlign: "right" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "#8aa4b8", padding: 24 }}>
                    No license keys found.
                  </td>
                </tr>
              ) : (
                filtered.map((lic) => {
                  const eff = computeEffectiveStatus(lic);
                  const isBusy = busyId === lic.id;
                  return (
                    <tr key={lic.id}>
                      <td>
                        <div className="font-mono" style={{ color: "#00f0ff", fontWeight: 700 }}>
                          {lic.maskedKey}
                        </div>
                        <div className="font-mono" style={{ fontSize: 11, color: "#53697d" }}>
                          {lic.id}
                        </div>
                      </td>
                      <td>{durationLabel(lic.durationType)}</td>
                      <td>
                        <span className={`fxk-badge badge-${eff}`}>{eff}</span>
                      </td>
                      <td className="font-mono" style={{ fontSize: 12 }}>
                        {lic.boundDeviceId ? `${lic.boundDeviceId.slice(0, 14)}…` : "Unbound"}
                      </td>
                      <td>
                        {lic.durationType === "LIFETIME" ? "Never" : formatTimestamp(lic.expiresAt)}
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                          <button
                            type="button"
                            className="fxk-btn fxk-btn-ghost fxk-btn-sm"
                            title="Details"
                            onClick={() => setSelectedLicense(lic)}
                          >
                            <Eye size={14} />
                          </button>
                          {(eff === "blocked" || eff === "revoked") && (
                            <button
                              type="button"
                              disabled={isBusy}
                              className="fxk-btn fxk-btn-emerald fxk-btn-sm"
                              title="Activate"
                              onClick={() => executeAction(lic, "ACTIVATE")}
                            >
                              <CheckCircle2 size={14} />
                            </button>
                          )}
                          {eff !== "blocked" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              className="fxk-btn fxk-btn-amber fxk-btn-sm"
                              title="Block"
                              onClick={() =>
                                setConfirmAction({ lic, action: "BLOCK", label: "Block this license key?" })
                              }
                            >
                              <Ban size={14} />
                            </button>
                          )}
                          {lic.boundDeviceId && (
                            <button
                              type="button"
                              disabled={isBusy}
                              className="fxk-btn fxk-btn-ghost fxk-btn-sm"
                              title="Reset Device Binding"
                              onClick={() =>
                                setConfirmAction({
                                  lic,
                                  action: "RESET_BINDING",
                                  label: "Reset bound device so a new device can activate this key?",
                                })
                              }
                            >
                              <RotateCcw size={14} />
                            </button>
                          )}
                          {eff !== "revoked" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              className="fxk-btn fxk-btn-danger fxk-btn-sm"
                              title="Revoke"
                              onClick={() =>
                                setConfirmAction({
                                  lic,
                                  action: "REVOKE",
                                  label: "Revoke this license key?",
                                })
                              }
                            >
                              <ShieldOff size={14} />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isBusy}
                            className="fxk-btn fxk-btn-danger fxk-btn-sm"
                            title="Delete"
                            onClick={() =>
                              setConfirmAction({
                                lic,
                                action: "DELETE",
                                label: "Delete this key permanently?",
                              })
                            }
                          >
                            <Trash2 size={14} />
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
      </div>

      {generatedKeys && (
        <div className="fxk-modal-backdrop">
          <div className="fxk-card fxk-card-glow fxk-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 className="font-display" style={{ margin: 0, color: "#00f0ff", fontSize: 16 }}>
                COPY YOUR NEW KEYS
              </h3>
              <button
                type="button"
                className="fxk-btn fxk-btn-ghost fxk-btn-sm"
                onClick={() => setGeneratedKeys(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13, color: "#ffb300", marginTop: 0 }}>
              Plaintext keys are shown once and stored only as secure hashes in Firestore. Copy them now.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 14 }}>
              {generatedKeys.map((k) => (
                <div
                  key={k.licenseId}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    background: "#04070c",
                    border: "1px solid #1c2c40",
                    borderRadius: 10,
                    padding: "10px 12px",
                  }}
                >
                  <div>
                    <div className="font-mono" style={{ color: "#00f0ff", fontWeight: 700, fontSize: 14 }}>
                      {k.rawKey}
                    </div>
                    <div style={{ fontSize: 11, color: "#8aa4b8" }}>
                      {durationLabel(k.durationType)} • {k.licenseId}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="fxk-btn fxk-btn-ghost fxk-btn-sm"
                    onClick={() => copyText(k.rawKey)}
                  >
                    <Copy size={14} /> Copy
                  </button>
                </div>
              ))}
            </div>
            <button
              type="button"
              className="fxk-btn fxk-btn-primary"
              style={{ width: "100%" }}
              onClick={() => copyText(generatedKeys.map((k) => k.rawKey).join("\n"))}
            >
              <Copy size={15} /> Copy All Keys
            </button>
          </div>
        </div>
      )}

      {selectedLicense && (
        <div className="fxk-modal-backdrop" onClick={() => setSelectedLicense(null)}>
          <div className="fxk-card fxk-card-glow fxk-modal" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 className="font-display" style={{ margin: 0, color: "#00f0ff", fontSize: 16 }}>
                KEY DETAILS
              </h3>
              <button
                type="button"
                className="fxk-btn fxk-btn-ghost fxk-btn-sm"
                onClick={() => setSelectedLicense(null)}
              >
                <X size={16} />
              </button>
            </div>
            <div style={{ display: "grid", gap: 10, fontSize: 13 }}>
              <DetailRow label="License ID" value={selectedLicense.id} mono />
              <DetailRow label="Masked Key" value={selectedLicense.maskedKey} mono />
              <DetailRow label="Duration" value={durationLabel(selectedLicense.durationType)} />
              <DetailRow label="Status" value={computeEffectiveStatus(selectedLicense).toUpperCase()} />
              <DetailRow label="Activated" value={formatTimestamp(selectedLicense.activatedAt)} />
              <DetailRow
                label="Expiration"
                value={
                  selectedLicense.durationType === "LIFETIME"
                    ? "LIFETIME"
                    : formatTimestamp(selectedLicense.expiresAt)
                }
              />
              <DetailRow label="Last Login" value={formatTimestamp(selectedLicense.lastLoginAt)} />
              <DetailRow label="Device ID" value={selectedLicense.boundDeviceId || "Unbound"} mono />
              <DetailRow label="Notes" value={selectedLicense.notes || "—"} />
            </div>
          </div>
        </div>
      )}

      {confirmAction && (
        <div className="fxk-modal-backdrop">
          <div className="fxk-card fxk-modal" style={{ maxWidth: 420 }}>
            <h3 className="font-display" style={{ marginTop: 0, color: "#ff3b5c", fontSize: 15 }}>
              CONFIRM {confirmAction.action.replace("_", " ")}
            </h3>
            <p style={{ fontSize: 14, color: "#f0faff" }}>{confirmAction.label}</p>
            <div className="font-mono" style={{ fontSize: 13, color: "#00f0ff", marginBottom: 16 }}>
              {confirmAction.lic.maskedKey}
            </div>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button type="button" className="fxk-btn fxk-btn-ghost" onClick={() => setConfirmAction(null)}>
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmAction.lic.id}
                className="fxk-btn fxk-btn-danger"
                onClick={() => executeAction(confirmAction.lic, confirmAction.action)}
              >
                {busyId === confirmAction.lic.id ? "Working..." : "Confirm"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const DetailRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono,
}) => (
  <div
    style={{
      display: "flex",
      justifyContent: "space-between",
      gap: 12,
      paddingBottom: 8,
      borderBottom: "1px solid #1c2c40",
    }}
  >
    <span style={{ color: "#8aa4b8" }}>{label}</span>
    <span className={mono ? "font-mono" : ""} style={{ color: "#f0faff", textAlign: "right", wordBreak: "break-all" }}>
      {value}
    </span>
  </div>
);
