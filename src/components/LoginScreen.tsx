import React, { useState } from "react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { AlertTriangle, Eye, EyeOff, Lock, Mail, ShieldCheck, Wrench } from "lucide-react";
import {
  auth,
  clearWebAppConfig,
  hasSavedBrowserConfig,
  isFirebaseConfigured,
  PROJECT_ID,
  saveWebAppConfig,
  SUPER_ADMIN_EMAIL,
} from "../services/firebaseClient";

interface LoginScreenProps {
  authError?: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ authError }) => {
  const [email, setEmail] = useState(SUPER_ADMIN_EMAIL);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const [apiKeyInput, setApiKeyInput] = useState("");
  const [appIdInput, setAppIdInput] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth || !isFirebaseConfigured) {
      setLocalError("Connect your Firebase Web App API Key & App ID below first.");
      return;
    }
    setLocalError(null);
    setSubmitting(true);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err: unknown) {
      setLocalError(err instanceof Error ? err.message : "Email/password sign-in failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKeyInput.trim() || !appIdInput.trim()) {
      setLocalError("Please enter both Firebase Web API Key and Web App ID.");
      return;
    }
    saveWebAppConfig(apiKeyInput, appIdInput);
  };

  const visibleError = authError || localError;

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div className="fxk-card fxk-card-glow" style={{ width: "100%", maxWidth: 460, padding: 24 }}>
        <div style={{ textAlign: "center", marginBottom: 22 }}>
          <div
            style={{
              width: 58,
              height: 58,
              borderRadius: 16,
              background: "rgba(0, 240, 255, 0.12)",
              border: "1px solid rgba(0, 240, 255, 0.45)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 12,
            }}
          >
            <ShieldCheck size={30} color="#00f0ff" />
          </div>
          <h1 className="font-display" style={{ margin: 0, fontSize: 22, color: "#00f0ff" }}>
            FAHIM X KING
          </h1>
          <div
            className="font-mono"
            style={{ fontSize: 11, color: "#8aa4b8", marginTop: 6, letterSpacing: "0.12em" }}
          >
            SUPER_ADMIN PORTAL // EMAIL + PASSWORD
          </div>
        </div>

        {visibleError && (
          <div
            style={{
              padding: "12px 14px",
              borderRadius: 10,
              background: "rgba(255, 59, 92, 0.14)",
              border: "1px solid rgba(255, 59, 92, 0.45)",
              color: "#ff9ab0",
              fontSize: 13,
              display: "flex",
              gap: 8,
              alignItems: "flex-start",
              marginBottom: 16,
            }}
          >
            <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{visibleError}</span>
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div>
            <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
              SUPER_ADMIN Email
            </label>
            <div style={{ position: "relative" }}>
              <Mail
                size={15}
                color="#53697d"
                style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                className="fxk-input"
                style={{ paddingLeft: 36 }}
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="fmia55501@gmail.com"
              />
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, color: "#8aa4b8", marginBottom: 6 }}>
              Password
            </label>
            <div style={{ position: "relative" }}>
              <Lock
                size={15}
                color="#53697d"
                style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}
              />
              <input
                className="fxk-input"
                style={{ paddingLeft: 36, paddingRight: 42 }}
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter SUPER_ADMIN password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: 8,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  color: "#8aa4b8",
                  cursor: "pointer",
                  padding: 6,
                }}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="fxk-btn fxk-btn-primary"
            disabled={submitting || !isFirebaseConfigured}
            style={{ width: "100%", marginTop: 4 }}
          >
            {submitting ? "Verifying SUPER_ADMIN..." : "SIGN IN TO ADMIN DASHBOARD"}
          </button>
        </form>

        {!isFirebaseConfigured && (
          <form
            onSubmit={handleSaveConfig}
            style={{
              marginTop: 18,
              padding: 14,
              borderRadius: 12,
              background: "rgba(255, 179, 0, 0.08)",
              border: "1px solid rgba(255, 179, 0, 0.4)",
              color: "#ffd573",
              fontSize: 12,
              lineHeight: 1.5,
              display: "flex",
              flexDirection: "column",
              gap: 10,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 13 }}>
              <Wrench size={15} />
              <span>Connect Firebase Web App ({PROJECT_ID})</span>
            </div>
            <div>
              In Firebase Console → <strong>Project Settings → Your apps → Web</strong>, paste your public{" "}
              <code>apiKey</code> &amp; <code>appId</code> below (or set GitHub Pages Variables):
            </div>
            <input
              className="fxk-input"
              placeholder="VITE_FIREBASE_API_KEY (AIza...)"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
            />
            <input
              className="fxk-input"
              placeholder="VITE_FIREBASE_APP_ID (1:817035296686:web:...)"
              value={appIdInput}
              onChange={(e) => setAppIdInput(e.target.value)}
            />
            <button type="submit" className="fxk-btn fxk-btn-amber" style={{ width: "100%" }}>
              Save Web App Config &amp; Reload
            </button>
          </form>
        )}

        {isFirebaseConfigured && hasSavedBrowserConfig && (
          <div style={{ textAlign: "center", marginTop: 12 }}>
            <button
              type="button"
              className="fxk-btn fxk-btn-ghost fxk-btn-sm"
              onClick={clearWebAppConfig}
            >
              Reset Browser Web Config
            </button>
          </div>
        )}

        <p style={{ fontSize: 11, color: "#53697d", textAlign: "center", marginTop: 16, marginBottom: 0 }}>
          Server-verified SUPER_ADMIN access • Never stores LICENSE_HMAC_PEPPER in frontend.
        </p>
      </div>
    </div>
  );
};
