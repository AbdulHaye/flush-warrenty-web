import React from "react";
import { Navigate } from "react-router-dom";
import { getSession } from "../../lib/ghl";

// The backend verifies the signed session on every /api/auth/me call;
// this only decides whether to show the login page.
const ProtectedRoute = ({ children }) => {
  if (!getSession()) {
    return <Navigate to="/my-account" replace />;
  }
  return children;
};

export default ProtectedRoute;
