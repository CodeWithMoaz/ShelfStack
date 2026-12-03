import React from "react";
import { Navigate, useLocation } from "react-router";
import { isAdminUser, readSessionUser } from "../../api/client";

const RequireAuth = ({ children }) => {
  const location = useLocation();
  const [user, setUser] = React.useState(() => readSessionUser());

  React.useEffect(() => {
    const refreshUser = () => setUser(readSessionUser());
    window.addEventListener("shelfstack-session-updated", refreshUser);
    window.addEventListener("storage", refreshUser);
    return () => {
      window.removeEventListener("shelfstack-session-updated", refreshUser);
      window.removeEventListener("storage", refreshUser);
    };
  }, []);

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (isAdminUser(user)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
};

export default RequireAuth;
