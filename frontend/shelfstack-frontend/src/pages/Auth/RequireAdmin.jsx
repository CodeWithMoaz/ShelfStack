import React from "react";
import { Navigate } from "react-router";
import { isAdminUser, readSessionUser } from "../../api/client";

const RequireAdmin = ({ children }) => {
  const user = readSessionUser();

  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (!isAdminUser(user)) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default RequireAdmin;
