import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { normalizeRole } from '../services/authService';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading, getDashboardPath } = useAuth();

  if (loading) {
    return (
      <div className="loading-spinner-container">
        <div className="loading-spinner"></div>
        <p>Verifying access rights...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const normalizedUserRole = normalizeRole ? normalizeRole(user.role) : user.role;
  const normalizedAllowed = (allowedRoles || []).map(r => normalizeRole ? normalizeRole(r) : r);

  if (allowedRoles && !allowedRoles.includes(user.role) && !normalizedAllowed.includes(normalizedUserRole)) {
    // User is logged in but doesn't have required role for this page
    const userHome = getDashboardPath(user.role);
    return <Navigate to={userHome} replace />;
  }

  return children;
};

export default ProtectedRoute;
