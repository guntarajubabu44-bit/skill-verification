import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';

export const ProtectedRoute = ({ allowedRoles, children }) => {
  const { isAuthenticated, normalizedRole, hasRole } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (allowedRoles && !hasRole(allowedRoles)) {
    // Redirect to user's authorized home dashboard
    const roleRoutes = {
      admin: '/admin/dashboard',
      doctor: '/doctor/dashboard',
      staff: '/staff/dashboard',
      patient: '/patient/dashboard',
    };
    const targetRoute = roleRoutes[normalizedRole] || '/patient/dashboard';
    return <Navigate to={targetRoute} replace />;
  }

  return children;
};

export default ProtectedRoute;
