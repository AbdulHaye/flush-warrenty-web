import React, { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { resetPassword, apiErrorMessage } from "../../lib/ghl";
import Navbar from "../Navbar/navbar";
import FlushWarrantyFooter from "../Footer/flushWarrantyFooter";
import "./AuthStyles.css";

// Opened from the link in the "reset password" email (sent by a GHL workflow).
function ResetPassword() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Password must be at least 8 characters");
    if (password !== confirm) return setError("Passwords do not match");
    setSaving(true);
    try {
      await resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not reset password. Please try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="auth-container">
        <h3 className="auth-title myaccount-title">Reset Password</h3>

        <div className="auth-form-wrapper">
          {!token ? (
            <p className="auth-error">This reset link is invalid.</p>
          ) : done ? (
            <>
              <p>Your password has been updated.</p>
              <div className="auth-button-group">
                <button
                  type="button"
                  className="auth-button auth-button-primary"
                  onClick={() => navigate("/my-account")}
                >
                  GO TO LOGIN
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="auth-field">
                <label className="auth-label">
                  New password <span className="required-star">*</span>
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="auth-input"
                  minLength={8}
                  required
                />
              </div>
              <div className="auth-field">
                <label className="auth-label">
                  Confirm password <span className="required-star">*</span>
                </label>
                <input
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className="auth-input"
                  required
                />
              </div>

              {error && <p className="auth-error">{error}</p>}

              <div className="auth-button-group">
                <button
                  type="submit"
                  className="auth-button auth-button-primary"
                  disabled={saving}
                >
                  {saving ? "SAVING..." : "SET NEW PASSWORD"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
      <FlushWarrantyFooter />
    </>
  );
}

export default ResetPassword;
