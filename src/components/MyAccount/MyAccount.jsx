import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { login, forgotPassword, apiErrorMessage } from "../../lib/ghl";
import Navbar from "../Navbar/navbar";
import FlushWarrantyFooter from "../Footer/flushWarrantyFooter";
import "./AuthStyles.css";

function MyAccount() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState("");
  const [showForgotPasswordModal, setShowForgotPasswordModal] = useState(false);
  const [forgotPasswordError, setForgotPasswordError] = useState("");
  const [forgotPasswordSuccess, setForgotPasswordSuccess] = useState("");
  const [isSendingReset, setIsSendingReset] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoggingIn) return;
    setIsLoggingIn(true);
    setError("");
    try {
      await login(email, password);
      navigate("/dashboard");
    } catch (err) {
      setError(apiErrorMessage(err, "Error logging in. Please try again."));
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!forgotPasswordEmail) {
      setForgotPasswordError("Please enter your email address");
      return;
    }

    setIsSendingReset(true);
    setForgotPasswordError("");
    setForgotPasswordSuccess("");

    try {
      const result = await forgotPassword(forgotPasswordEmail);
      setForgotPasswordSuccess(result.message);
      setForgotPasswordEmail("");
      setTimeout(() => {
        setShowForgotPasswordModal(false);
        setForgotPasswordSuccess("");
      }, 3000);
    } catch (err) {
      setForgotPasswordError(
        apiErrorMessage(err, "Failed to send reset request. Please try again.")
      );
    } finally {
      setIsSendingReset(false);
    }
  };

  return (
    <>
      <Navbar />
      <div className="auth-container">
        <h3 className="auth-title myaccount-title">My Account</h3>

        <div className="auth-form-wrapper">
          <form onSubmit={handleSubmit}>
            <h4 className="auth-subtitle login-text">Login</h4>

            <div className="auth-field">
              <label className="auth-label">
                Email address <span className="required-star">*</span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="auth-input"
                required
              />
            </div>

            <div className="auth-field">
              <label className="auth-label">
                Password <span className="required-star">*</span>
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="auth-input"
                required
              />
            </div>

            <div className="forgot-password-link">
              <button
                type="button"
                className="text-button"
                onClick={() => setShowForgotPasswordModal(true)}
              >
                Forgot Password?
              </button>
            </div>

            {error && <p className="auth-error">{error}</p>}

            <div className="auth-button-group">
              <button
                type="submit"
                className="auth-button auth-button-primary"
                disabled={isLoggingIn}
              >
                {isLoggingIn ? (
                  <>
                    <span className="button-spinner"></span>
                    Processing...
                  </>
                ) : (
                  "LOG IN"
                )}
              </button>
              <button
                type="button"
                className="auth-button auth-button-secondary"
                onClick={() => navigate("/signup")}
              >
                SIGN UP
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Enhanced Custom Forgot Password Modal */}
      {showForgotPasswordModal && (
        <div
          className="custom-modal-overlay"
          onClick={() => {
            setShowForgotPasswordModal(false);
            setForgotPasswordError("");
            setForgotPasswordSuccess("");
          }}
        >
          <div className="custom-modal" onClick={(e) => e.stopPropagation()}>
            <div className="custom-modal-header">
              <h3>Reset Your Password</h3>
              <button
                className="custom-modal-close"
                onClick={() => {
                  setShowForgotPasswordModal(false);
                  setForgotPasswordError("");
                  setForgotPasswordSuccess("");
                }}
                aria-label="Close"
              >
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 4L4 12"
                    stroke="#6B7280"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M4 4L12 12"
                    stroke="#6B7280"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
            <div className="custom-modal-body">
              <div className="modal-icon">
                <svg
                  width="48"
                  height="48"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 15V17M6 21H18C19.1046 21 20 20.1046 20 19V13C20 11.8954 19.1046 11 18 11H6C4.89543 11 4 11.8954 4 13V19C4 20.1046 4.89543 21 6 21ZM16 11V7C16 4.79086 14.2091 3 12 3C9.79086 3 8 4.79086 8 7V11H16Z"
                    stroke="#3B82F6"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <p className="modal-description">
                Please provide your email address to recover your password.
              </p>

              <div className="auth-field">
                <label className="auth-label">
                  Email Address <span className="required-star">*</span>
                </label>
                <input
                  type="email"
                  value={forgotPasswordEmail}
                  onChange={(e) => setForgotPasswordEmail(e.target.value)}
                  className="auth-input"
                  placeholder="your@email.com"
                  required
                />
              </div>

              {forgotPasswordError && (
                <div className="auth-error-message">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M8 5V8M8 11H8.01M15 8C15 11.866 11.866 15 8 15C4.13401 15 1 11.866 1 8C1 4.13401 4.13401 1 8 1C11.866 1 15 4.13401 15 8Z"
                      stroke="#EF4444"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{forgotPasswordError}</span>
                </div>
              )}
              {forgotPasswordSuccess && (
                <div className="auth-success-message">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M13 4L6 12L3 9"
                      stroke="#10B981"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{forgotPasswordSuccess}</span>
                </div>
              )}
            </div>
            <div className="custom-modal-footer">
              <button
                type="button"
                className="auth-button auth-button-tertiary"
                onClick={() => {
                  setShowForgotPasswordModal(false);
                  setForgotPasswordError("");
                  setForgotPasswordSuccess("");
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                className="auth-button auth-button-primary"
                onClick={handleForgotPassword}
                disabled={isSendingReset}
              >
                {isSendingReset ? (
                  <>
                    <span className="button-spinner"></span>
                    Sending...
                  </>
                ) : (
                  "Send"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <FlushWarrantyFooter />
    </>
  );
}

export default MyAccount;
