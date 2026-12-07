import type { Timestamp } from "firebase/firestore";

export type DurationType = "1_DAY" | "7_DAYS" | "30_DAYS" | "90_DAYS" | "LIFETIME";
export type LicenseStatus = "unused" | "active" | "expired" | "blocked" | "revoked";

export interface LicenseDoc {
  id: string;
  maskedKey: string;
  durationType: DurationType;
  durationDays: number;
  status: LicenseStatus;
  boundDeviceId: string;
  boundUserUid: string;
  activatedAt?: Timestamp | null;
  expiresAt?: Timestamp | null;
  lastLoginAt?: Timestamp | null;
  createdByUid: string;
  notes?: string | null;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface SaleDoc {
  id: string;
  customerRef: string;
  licenseId: string;
  maskedKey: string;
  durationType: DurationType;
  amountUsd: number;
  paymentStatus: "paid" | "pending" | "refunded";
  saleDate?: Timestamp | null;
  recordedByUid: string;
  createdAt?: Timestamp | null;
}

export interface LoginHistoryDoc {
  id: string;
  licenseId: string;
  maskedKey: string;
  userId: string;
  installationId: string;
  eventType: string;
  outcome: "SUCCESS" | "DENIED";
  reason: string;
  createdAt?: Timestamp | null;
}

export interface AppSettingsDoc {
  appName: string;
  developer: string;
  maintenanceMode: boolean;
  minSupportedVersionCode: number;
}

export interface GeneratedKeyResult {
  licenseId: string;
  rawKey: string;
  maskedKey: string;
  durationType: DurationType;
}

/**
 * Documented optional future-use models for Reseller, Commission & Withdrawal expansion.
 * Not required for current direct-to-customer operation.
 */
export interface FutureResellerDoc {
  id: string;
  displayName: string;
  email: string;
  commissionPercent: number;
  availableBalanceUsd: number;
  status: "active" | "suspended";
  createdAt?: Timestamp | null;
}

export interface FutureCommissionDoc {
  id: string;
  resellerId: string;
  saleId: string;
  licenseId: string;
  commissionUsd: number;
  status: "pending" | "credited" | "reversed";
  createdAt?: Timestamp | null;
}

export interface FutureWithdrawalRequestDoc {
  id: string;
  resellerId: string;
  amountUsd: number;
  method: string;
  destination: string;
  status: "pending" | "approved" | "rejected";
  requestedAt?: Timestamp | null;
  processedAt?: Timestamp | null;
}

export function durationLabel(duration: DurationType): string {
  switch (duration) {
    case "1_DAY":
      return "1 DAY";
    case "7_DAYS":
      return "7 DAYS";
    case "30_DAYS":
      return "30 DAYS";
    case "90_DAYS":
      return "90 DAYS";
    case "LIFETIME":
      return "LIFETIME";
  }
}

export function formatTimestamp(ts?: Timestamp | null): string {
  if (!ts) return "—";
  try {
    return ts.toDate().toLocaleString();
  } catch {
    return "—";
  }
}

export function computeEffectiveStatus(lic: LicenseDoc): LicenseStatus {
  if (lic.status === "blocked" || lic.status === "revoked" || lic.status === "unused") {
    return lic.status;
  }
  if (lic.status === "expired") return "expired";
  if (lic.expiresAt && lic.expiresAt.toMillis() <= Date.now()) {
    return "expired";
  }
  return lic.status;
}
