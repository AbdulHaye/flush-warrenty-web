import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { signup, apiErrorMessage } from "../../lib/ghl";
import Navbar from "../Navbar/navbar";
import FlushWarrantyFooter from "../Footer/flushWarrantyFooter";
import "./AuthStyles.css";

function SignUp() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    try {
      await signup(email, password);
      navigate("/my-account");
    } catch (err) {
      setError(apiErrorMessage(err, "Error signing up. Please try again."));
    }
  };

  return (
    <>
      <Navbar />
      <div className="auth-container">
        <h3 className="auth-title myaccount-title">Create an Account</h3>

        <div className="auth-form-wrapper">
          <form onSubmit={handleSubmit}>
            <h4 className="auth-subtitle login-text">Sign Up</h4>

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

            {error && <p className="auth-error">{error}</p>}

            <div className="auth-button-group">
              <button type="submit" className="auth-button auth-button-primary">
                SIGN UP
              </button>
              <button
                type="button"
                className="auth-button auth-button-secondary"
                onClick={() => navigate("/my-account")}
              >
                BACK TO LOGIN
              </button>
            </div>
          </form>
        </div>
      </div>
      <FlushWarrantyFooter />
    </>
  );
}

export default SignUp;