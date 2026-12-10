import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, session } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!session.get()) return setReady(true);
    api.auth
      .me()
      .then((r) => {
        if (!r.user) session.clear();
        setUser(r.user);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const signedIn = useCallback(({ token, user }) => {
    session.set(token);
    setUser(user);
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch {}
    session.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, ready, signedIn, logout, isAdmin: user?.role === 'admin' }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
