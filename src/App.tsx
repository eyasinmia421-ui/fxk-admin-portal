import React, { useEffect, useState } from "react";
import { onAuthStateChanged, signOut, type User } from "firebase/auth";
import { collection, doc, getDoc, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import {
  Activity,
  CreditCard,
  DollarSign,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  ShieldCheck,
  Smartphone,
  X,
} from "lucide-react";
import { auth, db, isFirebaseConfigured, SUPER_ADMIN_EMAIL } from "./services/firebaseClient";
import { LoginScreen } from "./components/LoginScreen";
import { DashboardHome } from "./components/DashboardHome";
import { KeyManager } from "./components/KeyManager";
import { MembersDevices } from "./components/MembersDevices";
import { SalesAndPayments } from "./components/SalesAndPayments";
import { LoginHistoryView, SettingsView } from "./components/AuditAndSettings";
import type { AppSettingsDoc, LicenseDoc, LoginHistoryDoc, SaleDoc } from "./types/admin";

type AdminTab =
  | "dashboard"
  | "keys"
  | "members"
  | "sales"
  | "payments"
  | "history"
  | "settings";

export const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [licenses, setLicenses] = useState<LicenseDoc[]>([]);
  const [sales, setSales] = useState<SaleDoc[]>([]);
  const [history, setHistory] = useState<LoginHistoryDoc[]>([]);
  const [appSettings, setAppSettings] = useState<AppSettingsDoc>({
    appName: "FAHIM X KING",
    developer: "FAHIM",
    maintenanceMode: false,
    minSupportedVersionCode: 1,
  });
  const [toast, setToast] = useState<{ text: string; isError: boolean } | null>(null);

  const notify = (text: string, isError = false) => {
    setToast({ text, isError });
    window.setTimeout(() => setToast(null), 4200);
  };

  useEffect(() => {
    const firebaseAuth = auth;
    if (!isFirebaseConfigured || !firebaseAuth) {
      setAuthReady(true);
      return;
    }

    const unsub = onAuthStateChanged(firebaseAuth, async (nextUser) => {
      setUser(nextUser);
      setAuthError(null);

      if (!nextUser) {
        setIsSuperAdmin(false);
        setAuthReady(true);
        return;
      }

      try {
        const hasPasswordAuth = nextUser.providerData.some((p) => p.providerId === "password");
        if (!hasPasswordAuth) {
          setIsSuperAdmin(false);
          setAuthError("SUPER_ADMIN portal requires Email + Password authentication.");
          await signOut(firebaseAuth);
          return;
        }

        const emailLower = (nextUser.email || "").toLowerCase();
        const isOwner = nextUser.emailVerified === true && emailLower === SUPER_ADMIN_EMAIL;

        let isDbSuperAdmin = false;
        if (db && !isOwner) {
          const adminSnap = await getDoc(doc(db, "admin_users", nextUser.uid));
          const role = String(adminSnap.data()?.role || "").toLowerCase();
          isDbSuperAdmin =
            adminSnap.exists() &&
            adminSnap.data()?.active === true &&
            (role === "owner" || role === "super_admin");
        }

        if (isOwner || isDbSuperAdmin) {
          setIsSuperAdmin(true);
        } else {
          setIsSuperAdmin(false);
          setAuthError(
            emailLower === SUPER_ADMIN_EMAIL && !nextUser.emailVerified
              ? `Verify ${nextUser.email} in Firebase Authentication or add an active SUPER_ADMIN record in admin_users/${nextUser.uid}.`
              : `Account ${nextUser.email || nextUser.uid} is not authorized as SUPER_ADMIN.`
          );
          await signOut(firebaseAuth);
        }
      } catch (err: unknown) {
        setIsSuperAdmin(false);
        setAuthError(err instanceof Error ? err.message : "Failed to verify SUPER_ADMIN role.");
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!db || !user || !isSuperAdmin) return;

    const unsubLicenses = onSnapshot(
      query(collection(db, "licenses"), orderBy("createdAt", "desc")),
      (snap) => {
        setLicenses(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LicenseDoc, "id">) }))
        );
      },
      (err) => notify(`Licenses sync error: ${err.message}`, true)
    );

    const unsubSales = onSnapshot(
      query(collection(db, "sales"), orderBy("createdAt", "desc")),
      (snap) => {
        setSales(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SaleDoc, "id">) })));
      },
      (err) => notify(`Sales sync error: ${err.message}`, true)
    );

    const unsubHistory = onSnapshot(
      query(collection(db, "login_history"), orderBy("createdAt", "desc"), limit(150)),
      (snap) => {
        setHistory(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LoginHistoryDoc, "id">) }))
        );
      },
      (err) => notify(`Login history sync error: ${err.message}`, true)
    );

    const unsubSettings = onSnapshot(doc(db, "app_settings", "public_config"), (snap) => {
      if (snap.exists()) {
        const d = snap.data();
        setAppSettings({
          appName: String(d.appName || "FAHIM X KING"),
          developer: String(d.developer || "FAHIM"),
          maintenanceMode: Boolean(d.maintenanceMode),
          minSupportedVersionCode: Number(d.minSupportedVersionCode || 1),
        });
      }
    });

    return () => {
      unsubLicenses();
      unsubSales();
      unsubHistory();
      unsubSettings();
    };
  }, [user, isSuperAdmin]);

  if (!authReady) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", color: "#00f0ff" }}>
        <div className="font-display">LOADING FAHIM X KING PORTAL...</div>
      </div>
    );
  }

  if (!isFirebaseConfigured || !user || !isSuperAdmin) {
    return <LoginScreen authError={authError} />;
  }

  const jumpToGenerateKey = () => {
    setActiveTab("keys");
    setMobileMenuOpen(false);
    window.setTimeout(() => {
      document.getElementById("fxk-generate-key-form")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 50);
  };

  const navItems: Array<{ id: AdminTab; label: string; shortLabel: string; icon: React.ReactNode }> = [
    { id: "dashboard", label: "Admin Dashboard", shortLabel: "Home", icon: <LayoutDashboard size={17} /> },
    { id: "keys", label: "Generate & Keys", shortLabel: "Keys", icon: <KeyRound size={17} /> },
    { id: "members", label: "Members & Devices", shortLabel: "Devices", icon: <Smartphone size={17} /> },
    { id: "sales", label: "Direct Sales", shortLabel: "Sales", icon: <DollarSign size={17} /> },
    { id: "payments", label: "Payment History", shortLabel: "Payments", icon: <CreditCard size={17} /> },
    { id: "history", label: "Login History", shortLabel: "Logins", icon: <Activity size={17} /> },
    { id: "settings", label: "App Settings", shortLabel: "Settings", icon: <Settings size={17} /> },
  ];

  const bottomItems = navItems.slice(0, 5);

  const selectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  return (
    <div className="fxk-shell">
      {/* Mobile Top Header */}
      <header className="fxk-mobile-topbar">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ShieldCheck size={20} color="#00f0ff" />
          <span className="font-display" style={{ fontSize: 14, color: "#00f0ff" }}>
            FAHIM X KING
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button
            type="button"
            className="fxk-btn fxk-btn-primary fxk-btn-sm"
            onClick={jumpToGenerateKey}
          >
            <Plus size={14} /> KEY
          </button>
          <button
            type="button"
            aria-label="Open menu"
            className="fxk-btn fxk-btn-ghost fxk-btn-sm"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
          >
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div
          style={{
            position: "fixed",
            inset: "57px 0 0 0",
            background: "rgba(4, 7, 12, 0.96)",
            zIndex: 55,
            padding: 16,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            overflowY: "auto",
          }}
        >
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className="fxk-btn"
                style={{
                  justifyContent: "flex-start",
                  background: active ? "rgba(0, 240, 255, 0.14)" : "#0d1624",
                  color: active ? "#00f0ff" : "#f0faff",
                  borderColor: active ? "rgba(0, 240, 255, 0.4)" : "#1c2c40",
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            className="fxk-btn fxk-btn-danger"
            style={{ marginTop: 12 }}
            onClick={() => auth && signOut(auth)}
          >
            <LogOut size={15} /> Sign Out ({user.email})
          </button>
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="fxk-sidebar">
        <div style={{ padding: "8px 10px 16px", borderBottom: "1px solid #1c2c40" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <ShieldCheck size={22} color="#00f0ff" />
            <div>
              <div className="font-display" style={{ fontSize: 15, color: "#00f0ff" }}>
                FAHIM X KING
              </div>
              <div style={{ fontSize: 11, color: "#8aa4b8" }}>SUPER_ADMIN PANEL</div>
            </div>
          </div>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 8 }}>
          {navItems.map((item) => {
            const selected = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className="fxk-btn"
                style={{
                  justifyContent: "flex-start",
                  background: selected ? "rgba(0, 240, 255, 0.14)" : "transparent",
                  color: selected ? "#00f0ff" : "#8aa4b8",
                  borderColor: selected ? "rgba(0, 240, 255, 0.4)" : "transparent",
                }}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto", paddingTop: 14, borderTop: "1px solid #1c2c40" }}>
          <div style={{ fontSize: 12, color: "#8aa4b8", marginBottom: 8, wordBreak: "break-all" }}>
            Signed in as <strong style={{ color: "#f0faff" }}>{user.email}</strong>
          </div>
          <button
            type="button"
            className="fxk-btn fxk-btn-danger"
            style={{ width: "100%" }}
            onClick={() => auth && signOut(auth)}
          >
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="fxk-main">
        {toast && (
          <div
            style={{
              marginBottom: 14,
              padding: "11px 14px",
              borderRadius: 12,
              background: toast.isError ? "rgba(255, 59, 92, 0.14)" : "rgba(0, 240, 255, 0.12)",
              border: `1px solid ${toast.isError ? "#ff3b5c" : "#00f0ff"}`,
              color: toast.isError ? "#ff9eb0" : "#00f0ff",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {toast.text}
          </div>
        )}

        {activeTab === "dashboard" && (
          <DashboardHome
            licenses={licenses}
            sales={sales}
            history={history}
            onGenerateKey={jumpToGenerateKey}
            onNavigate={selectTab}
          />
        )}
        {activeTab === "keys" && (
          <KeyManager user={user} licenses={licenses} onNotify={notify} />
        )}
        {activeTab === "members" && (
          <MembersDevices user={user} licenses={licenses} history={history} onNotify={notify} />
        )}
        {activeTab === "sales" && (
          <SalesAndPayments
            user={user}
            licenses={licenses}
            sales={sales}
            mode="sales"
            onNotify={notify}
          />
        )}
        {activeTab === "payments" && (
          <SalesAndPayments
            user={user}
            licenses={licenses}
            sales={sales}
            mode="payments"
            onNotify={notify}
          />
        )}
        {activeTab === "history" && <LoginHistoryView history={history} />}
        {activeTab === "settings" && <SettingsView settings={appSettings} onNotify={notify} />}
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="fxk-mobile-bottomnav" aria-label="Mobile navigation">
        {bottomItems.map((item) => {
          const selected = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectTab(item.id)}
              style={{
                background: "transparent",
                border: "none",
                color: selected ? "#00f0ff" : "#8aa4b8",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 4,
                fontSize: 10,
                fontWeight: 600,
                padding: "6px 2px",
                cursor: "pointer",
              }}
            >
              {item.icon}
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default App;
