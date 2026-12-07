import { initializeApp, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth, type User } from "firebase/auth";
import { getFirestore, type Firestore } from "firebase/firestore";

const WEB_CONFIG_STORAGE_KEY = "fxk_standalone_web_config_v1";

interface SavedWebConfig {
  apiKey?: string;
  appId?: string;
}

function readSavedWebConfig(): SavedWebConfig {
  try {
    const raw = window.localStorage.getItem(WEB_CONFIG_STORAGE_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as SavedWebConfig;
  } catch {
    return {};
  }
}

export function saveWebAppConfig(apiKey: string, appId: string): void {
  window.localStorage.setItem(
    WEB_CONFIG_STORAGE_KEY,
    JSON.stringify({ apiKey: apiKey.trim(), appId: appId.trim() })
  );
  window.location.reload();
}

export function clearWebAppConfig(): void {
  window.localStorage.removeItem(WEB_CONFIG_STORAGE_KEY);
  window.location.reload();
}

const savedCfg = typeof window !== "undefined" ? readSavedWebConfig() : {};

export const PROJECT_ID =
  import.meta.env.VITE_FIREBASE_PROJECT_ID || "gen-lang-client-0080332875";

export const DATABASE_ID =
  import.meta.env.VITE_FIRESTORE_DATABASE_ID ||
  "ai-studio-android-fahimxki-de1273d7-fd51-4541-96e0-b1a43505205f";

export const FUNCTIONS_BASE_URL = (
  import.meta.env.VITE_FUNCTIONS_BASE_URL ||
  "https://us-central1-gen-lang-client-0080332875.cloudfunctions.net"
).replace(/\/$/, "");

export const SUPER_ADMIN_EMAIL = (
  import.meta.env.VITE_SUPER_ADMIN_EMAIL || "fmia55501@gmail.com"
).toLowerCase();

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || savedCfg.apiKey || "",
  authDomain:
    import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ||
    "gen-lang-client-0080332875.firebaseapp.com",
  projectId: PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || savedCfg.appId || "",
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey.trim() && firebaseConfig.appId.trim()
);

export const hasSavedBrowserConfig = Boolean(savedCfg.apiKey && savedCfg.appId);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;

if (isFirebaseConfigured) {
  appInstance = initializeApp(firebaseConfig);
  authInstance = getAuth(appInstance);
  dbInstance = getFirestore(appInstance, DATABASE_ID);
}

export const auth = authInstance;
export const db = dbInstance;

export async function callCloudFunction<T>(
  user: User,
  functionName:
    | "generateLicenseKeys"
    | "adminLicenseAction"
    | "adminRecordSale",
  payload: Record<string, unknown>
): Promise<T> {
  const idToken = await user.getIdToken(false);
  const response = await fetch(`${FUNCTIONS_BASE_URL}/${functionName}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.ok === false) {
    throw new Error(
      typeof data.message === "string" && data.message.trim()
        ? data.message
        : `Cloud Function ${functionName} failed (${response.status})`
    );
  }
  return data as T;
}
