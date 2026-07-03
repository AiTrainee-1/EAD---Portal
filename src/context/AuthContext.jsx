import { createContext, useContext, useState, useEffect } from 'react';
import { createToken, verifyToken, getStoredToken, clearToken } from '../utils/jwtUtils';
import { setServiceUser } from '../services/sheetsService';

const AuthContext = createContext(null);

const ADMIN_USER = import.meta.env.VITE_ADMIN_USERNAME || 'admin';
const ADMIN_PASS = import.meta.env.VITE_ADMIN_PASSWORD || 'admin123';

export function AuthProvider({ children }) {
  const [isAdmin, setIsAdmin]   = useState(false);
  const [appReady, setAppReady] = useState(false);
  const [adminUser, setAdminUser] = useState(null);

  // ── On mount: check persisted token ──
  useEffect(() => {
    (async () => {
      const token = getStoredToken();
      if (token) {
        const payload = await verifyToken(token);
        if (payload) {
          setIsAdmin(true);
          setAdminUser(payload.sub);
          setServiceUser(payload.sub);
        }
      }
      setAppReady(true);
    })();
  }, []);

  // ── Login ──
  async function login(username, password) {
    if (username.trim() === ADMIN_USER && password === ADMIN_PASS) {
      await createToken(username.trim());
      setIsAdmin(true);
      setAdminUser(username.trim());
      setServiceUser(username.trim());
      return { success: true };
    }
    return { success: false, error: 'Invalid credentials. Please try again.' };
  }

  // ── Logout ──
  function logout() {
    clearToken();
    setIsAdmin(false);
    setAdminUser(null);
  }

  return (
    <AuthContext.Provider value={{ isAdmin, appReady, adminUser, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
