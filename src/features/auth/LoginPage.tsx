import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { login as loginRequest } from "@/api/auth";
import { getMe } from "@/api/auth";
import { extractErrorMessage } from "@/api/client";
import { useAuthStore } from "@/app/authStore";
import { canAccessConsole } from "@/lib/permissions";
import "./login.css";

export function LoginPage() {
  const navigate = useNavigate();
  const { setSession, setUser, accessToken, user } = useAuthStore();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (accessToken && user && canAccessConsole(user)) {
      navigate("/overview", { replace: true });
    }
  }, [accessToken, user, navigate]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLocked(false);
    setBusy(true);
    try {
      const res = await loginRequest(email.trim(), pw);
      setSession(res);

      const me = await getMe();
      const enriched = {
        id: me.id,
        email: me.email,
        name: me.name,
        role: me.role,
        roleSlug: me.roleSlug,
        roleId: me.roleId,
        roleLabel: me.roleLabel,
        permissions: me.permissions ?? [],
      };

      if (!canAccessConsole(enriched)) {
        setLocked(true);
        return;
      }

      setUser(enriched);
      navigate("/overview", { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <div className="auth-art">
        <svg className="glyph-paths" viewBox="0 0 600 800" fill="none" stroke="oklch(100% 0 0 / .08)" strokeWidth="1.5">
          <path d="M40 120 C 180 60, 220 260, 360 200 S 560 320, 540 460" />
          <path d="M80 700 C 200 620, 180 460, 320 440 S 520 520, 560 380" />
          <circle cx="360" cy="200" r="5" fill="var(--ember)" stroke="none" />
          <circle cx="320" cy="440" r="5" fill="var(--ember)" stroke="none" />
          <circle cx="540" cy="460" r="4" fill="oklch(100% 0 0 /.4)" stroke="none" />
        </svg>
        <div className="brandline">
          <div className="mk">ፍ</div>
          <div>
            <b>FENA</b>
            <span>Admin Console</span>
          </div>
        </div>
        <div className="art-quote">
          <h2>The city after dark, kept in order.</h2>
          <p>
            Every rooftop, alley café and lamplit gallery that makes it to FENA passes through this
            desk. Sign in to keep the field guide true.
          </p>
        </div>
        <div className="art-foot">
          <div>
            <b>ፍና</b>field guide
          </div>
          <div>
            <b>Addis Ababa</b>tonight
          </div>
        </div>
      </div>

      <div className="auth-form">
        <div className="form-card">
          {locked && (
            <div className="unauth" role="alert">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
              </svg>
              <div>
                <b style={{ fontWeight: 700 }}>Access denied.</b> This account doesn&apos;t have console
                access. Ask a superadmin to assign a role with{" "}
                <b style={{ fontFamily: "var(--mono)" }}>console.access</b>, then sign in again.
              </div>
            </div>
          )}

          <div className="eyebrow">Privileged access</div>
          <h1>Sign in to FENA</h1>
          <p className="lede">Console operators with assigned roles.</p>

          <form onSubmit={onSubmit} noValidate>
            <div className="field">
              <label htmlFor="email">Work email</label>
              <input
                className={`input ${error ? "err" : ""}`}
                id="email"
                type="email"
                placeholder="you@fena.app"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="pw">Password</label>
              <div className="pw-wrap">
                <input
                  className={`input ${error ? "err" : ""}`}
                  id="pw"
                  type={showPw ? "text" : "password"}
                  placeholder="••••••••••"
                  autoComplete="current-password"
                  value={pw}
                  onChange={(e) => setPw(e.target.value)}
                  required
                />
                <button type="button" className="pw-toggle" onClick={() => setShowPw((s) => !s)}>
                  {showPw ? "HIDE" : "SHOW"}
                </button>
              </div>
              {error && (
                <div className="err-msg">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <circle cx="12" cy="12" r="9" />
                    <path d="M12 8v5M12 16h.01" />
                  </svg>
                  {error}
                </div>
              )}
            </div>
            <div className="form-row">
              <label className="check">
                <input type="checkbox" defaultChecked /> Keep me signed in
              </label>
            </div>
            <button className="btn primary" type="submit" disabled={busy}>
              {busy ? "Authenticating…" : "Enter the console"}
            </button>
          </form>

          <p className="alt">Trouble signing in? Contact platform ops.</p>
        </div>
      </div>
    </div>
  );
}
