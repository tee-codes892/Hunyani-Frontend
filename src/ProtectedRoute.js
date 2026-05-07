import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { getFirstLogin, getToken } from './api/token';

const ProtectedRoute = () => {
  const location = useLocation();
  const { currentUser, loading } = useAuth();

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!getToken()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (getFirstLogin()) {
    return <Navigate to="/verify-code" replace />;
  }

  return currentUser ? <Outlet /> : <Navigate to="/login" replace state={{ from: location }} />;
};

export default ProtectedRoute; 