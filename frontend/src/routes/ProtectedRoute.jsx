import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import {
  isAdmin,
  isFarmer,
  isHtx,
  normalizeRole,
  getRoleHomePath,
} from '../utils/roles';

export const RoleBasedRedirect = () => {
  const { user } = useAuthStore();
  return <Navigate to={getRoleHomePath(user?.role)} replace />;
};

export const AnonymousRoute = ({ children }) => {
  const { token } = useAuthStore();
  if (token) return <Navigate to="/dashboard" replace />;
  return children;
};

export const ProtectedRoute = ({
  children,
  requireAdmin,
  farmerOnly,
  htxOnly,
  allowedRoles,
  canAccess,
}) => {
  const { user } = useAuthStore();
  if (!user) return <Navigate to="/login" replace />;
  if (farmerOnly && !isFarmer(user.role)) return <Navigate to="/403" replace />;
  if (htxOnly && !isHtx(user.role) && !isAdmin(user.role)) return <Navigate to="/403" replace />;
  if (allowedRoles && !allowedRoles.includes(normalizeRole(user.role))) return <Navigate to="/403" replace />;
  if (canAccess && !canAccess(user.role)) return <Navigate to="/403" replace />;
  if (requireAdmin && !isAdmin(user.role)) return <Navigate to="/403" replace />;
  return children;
};

export default ProtectedRoute;
