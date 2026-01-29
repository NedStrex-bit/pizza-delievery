import React from "react";
import { Navigate } from "react-router-dom";
import type { Role } from "./types";
import { useAuth } from "./AuthProvider";

interface ProtectedRouteProps {
  roles?: Role[];
  children: React.ReactElement;
}

export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/forbidden" replace />;
  }
  return children;
}
