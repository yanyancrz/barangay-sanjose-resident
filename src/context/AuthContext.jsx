import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { authService } from '../services/authService';
import { deviceAccessMessage, isWorkspaceAccount } from '../utils/deviceAccess';
const AuthContext = createContext(null);
const profileUser = session => session ? {
  ...session.profile,
  fullName: session.profile?.fullName || session.account.username,
  email: session.account.email,
  profilePhotoUrl: session.profile?.photoUrl || '',
  address: session.profile?.address ? [session.profile.address.houseNumber, session.profile.address.street, session.profile.address.subdivision, 'Barangay San Jose', session.profile.address.municipality, session.profile.address.province].join(', ') : '',
} : null;
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null); const [loading, setLoading] = useState(true); const [connectionError, setConnectionError] = useState(false);
  const [authAction, setAuthAction] = useState('');
  const loginRequest = useRef(null); const logoutRequest = useRef(null);
  async function refresh() {
    setConnectionError(false);
    try { const next = await authService.me(); setSession(next); return next; }
    catch (error) { setSession(null); if (error.response?.status !== 401) setConnectionError(true); return null; }
    finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);
  function login(values) {
    if (loginRequest.current) return loginRequest.current;
    setAuthAction('login');
    loginRequest.current = (async () => {
      try {
        const next = await authService.login(values);
        const restriction = deviceAccessMessage(isWorkspaceAccount(next.account));
        if (restriction) {
          try { await authService.logout(); setSession(null); }
          catch { setSession(next); }
          throw new Error(restriction, { cause: 'DEVICE_ACCESS_RESTRICTED' });
        }
        setSession(next);
        setConnectionError(false);
        return next;
      }
      finally { loginRequest.current = null; setAuthAction(''); }
    })();
    return loginRequest.current;
  }
  function logout() {
    if (logoutRequest.current) return logoutRequest.current;
    setAuthAction('logout');
    logoutRequest.current = (async () => {
      try { await authService.logout(); setSession(null); }
      finally { logoutRequest.current = null; setAuthAction(''); }
    })();
    return logoutRequest.current;
  }
  return <AuthContext.Provider value={{ user: profileUser(session), account: session?.account, isAdmin: session?.account?.roles?.includes('Admin') === true, isWorkspace: session?.account?.roles?.some(role=>['Admin','Staff'].includes(role)) === true && !session?.account?.roles?.includes('StaffDisabled'), profile: session?.profile, profileComplete: session?.profileComplete === true, isAuthenticated: !!session, loading, connectionError, authAction, isLoggingOut: authAction === 'logout', login, logout, refresh, isDemo: false }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
