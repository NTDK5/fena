import { useNavigate } from "react-router-dom";
import { logout } from "@/api/client";
import "./login.css";

export function Unauthorized() {
  const navigate = useNavigate();

  return (
    <div className="auth">
      <div className="auth-art">
        <div className="brandline">
          <div className="mk">ፍ</div>
          <div>
            <b>FENA</b>
            <span>Admin Console</span>
          </div>
        </div>
        <div className="art-quote">
          <h2>This desk is for editors.</h2>
          <p>Your account is signed in, but it isn’t a console role.</p>
        </div>
        <div />
      </div>
      <div className="auth-form">
        <div className="form-card">
          <div className="unauth" role="alert">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
            </svg>
            <div>
              <b style={{ fontWeight: 700 }}>Access denied.</b> This account doesn’t have superadmin
              privileges.
            </div>
          </div>
          <button
            className="btn primary"
            style={{ width: "100%", padding: 12 }}
            onClick={() => void logout(() => navigate("/login", { replace: true }))}
          >
            Sign in with a different account
          </button>
        </div>
      </div>
    </div>
  );
}
