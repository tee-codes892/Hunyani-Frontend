import React, { createContext, useContext, useState, useEffect } from 'react';
import { fetchCurrentSession } from './api/auth';
import { clearAuthState, getFirstLogin, getToken } from './api/token';

const AuthContext = createContext();

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadSession() {
      if (getFirstLogin()) {
        if (!cancelled) {
          setCurrentUser(null);
          setLoading(false);
        }
        return;
      }

      if (!getToken()) {
        if (!cancelled) {
          setCurrentUser(null);
          setLoading(false);
        }
        return;
      }
      try {
        const { user, employee } = await fetchCurrentSession();
        if (!cancelled) {
          if (user && employee) {
            user.role = employee.role;
          }
          setCurrentUser(user || null);
        }
      } catch {
        clearAuthState();
        if (!cancelled) setCurrentUser(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSession();
    return () => {
      cancelled = true;
    };
  }, []);

  const value = {
    currentUser,
    setCurrentUser,
    loading,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
}
