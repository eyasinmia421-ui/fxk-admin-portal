import React, { useMemo, useState } from "react";
import type { User } from "firebase/auth";
import { CreditCard, DollarSign } from "lucide-react";
import { callCloudFunction } from "../services/firebaseClient";
import { durationLabel, formatTimestamp, type LicenseDoc, type SaleDoc } from "../types/admin";

interface SalesAndPaymentsProps {
  user: User;
  licenses: LicenseDoc[];
  sales: SaleDoc[];
  mode: "sales" | "payments";
  onNotify: (msg: string, isError?: boolean) => void;
}

export const SalesAndPayments: React.FC<SalesAndPaymentsProps> = ({
  user,
  licenses,
  sales,
  mode,
  onNotify,
}) => {
  const [customerRef, setCustomerRef] = useState("");
  const [licenseId, setLicenseId] = useState("");
  const [amountUsd, setAmountUsd] = useState("15");
  const [paymentStatus, setPaymentStatus] = useState<"paid" | "pending" | "refunded">("paid");
  const [saving, setSaving] = useState(false);
  const [statusFilter, setStatusFilter] = useState<"all" | "paid" | "pending" | "refunded">("all");

  const totals = useMemo(() => {
    let paid = 0;
    let pending = 0;
    let refunded = 0;
    for (const s of sales) {
      const amt = Number(s.amountUsd || 0);
      if (s.paymentStatus === "paid") paid += amt;
      else if (s.paymentStatus === "pending") pending += amt;
      else if (s.paymentStatus === "refunded") refunded += amt;
    }
    return { paid, pending, refunded };
  }, [sales]);

  const visibleRows = useMemo(() => {
    if (statusFilter === "all") return sales;
    return sales.filter((s) => s.paymentStatus === statusFilter);
  }, [sales, statusFilter]);

  const handleRecordSale = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await callCloudFunction(user, "adminRecordSale", {
        customerRef: customerRef.trim(),
        licenseId: licenseId.trim(),
        amountUsd: Number(amountUsd),
        paymentStatus,
      });
      setCustomerRef("");
      onNotify("Sale & payment record saved to Firestore.");
    } catch (err: unknown) {
      onNotify(err instanceof Error ? err.message : "Failed to save sale.", true);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <div className="fxk-stats-grid">
        <div className="fxk-card" style={{ padding: 15 }}>
          <div style={{ fontSize: 12, color: "#8aa4b8" }}>Paid Total</div>
          <div className="font-display" style={{ fontSize: 22, color: "#00e676", marginTop: 4 }}>
            ${totals.paid.toFixed(2)}
          </div>
        </div>
        <div className="fxk-card" style={{ padding: 15 }}>
          <div style={{ fontSize: 12, color: "#8aa4b8" }}>Pending Payments</div>
          <div className="font-display" style={{ fontSize: 22, color: "#ffb300", marginTop: 4 }}>
            ${totals.pending.toFixed(2)}
          </div>
        </div>
        <div className="fxk-card" style={{ padding: 15 }}>
          <div style={{ fontSize: 12, color: "#8aa4b8" }}>Refunded Total</div>
          <div className="font-display" style={{ fontSize: 22, color: "#ff3b5c", marginTop: 4 }}>
            ${totals.refunded.toFixed(2)}
          </div>
        </div>
      </div>

      {mode === "sales" && (
        <form onSubmit={handleRecordSale} className="fxk-card fxk-card-glow" style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <DollarSign size={18} color="#00f0ff" />
            <h2 className="font-display" style={{ margin: 0, fontSize: 16, color: "#00f0ff" }}>
              RECORD DIRECT SALE
            </h2>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
              gap: 12,
              alignItems: "end",
            }}
          >
            <div>
              <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
                Customer Reference
              </label>
              <input
                className="fxk-input"
                required
                placeholder="@buyer or email"
                value={customerRef}
                onChange={(e) => setCustomerRef(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
                License Key
              </label>
              <select
                className="fxk-input"
                required
                value={licenseId}
                onChange={(e) => setLicenseId(e.target.value)}
              >
                <option value="">Select license...</option>
                {licenses.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.maskedKey} ({durationLabel(l.durationType)} — {l.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
                Amount (USD)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="fxk-input"
                required
                value={amountUsd}
                onChange={(e) => setAmountUsd(e.target.value)}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
                Payment Status
              </label>
              <select
                className="fxk-input"
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value as "paid" | "pending" | "refunded")}
              >
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>

            <button type="submit" className="fxk-btn fxk-btn-primary" disabled={saving}>
              {saving ? "Saving..." : "Save Direct Sale"}
            </button>
          </div>
        </form>
      )}

      <div className="fxk-card" style={{ padding: 16 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            marginBottom: 14,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <CreditCard size={18} color="#00f0ff" />
            <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: "#00f0ff" }}>
              {mode === "payments" ? "PAYMENT HISTORY" : "DIRECT SALES HISTORY"}
            </h3>
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {(["all", "paid", "pending", "refunded"] as const).map((st) => (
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
                <th>Customer</th>
                <th>Masked Key</th>
                <th>Plan</th>
                <th>Amount</th>
                <th>Payment Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: "center", color: "#8aa4b8", padding: 24 }}>
                    No sales or payment records found.
                  </td>
                </tr>
              ) : (
                visibleRows.map((sale) => (
                  <tr key={sale.id}>
                    <td style={{ fontWeight: 600 }}>{sale.customerRef}</td>
                    <td className="font-mono" style={{ color: "#00f0ff" }}>
                      {sale.maskedKey}
                    </td>
                    <td>{durationLabel(sale.durationType)}</td>
                    <td className="font-mono">${Number(sale.amountUsd).toFixed(2)}</td>
                    <td>
                      <span className={`fxk-badge badge-${sale.paymentStatus}`}>
                        {sale.paymentStatus}
                      </span>
                    </td>
                    <td>{formatTimestamp(sale.saleDate)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
