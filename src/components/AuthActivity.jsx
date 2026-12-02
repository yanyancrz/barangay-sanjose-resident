import { LoaderCircle, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LogoutLabel() {
  const { isLoggingOut } = useAuth();
  return <>{isLoggingOut ? <LoaderCircle size={17} className="spin" aria-hidden="true"/> : <LogOut size={17} aria-hidden="true"/>}<span>{isLoggingOut ? 'Logging out…' : 'Log out'}</span></>;
}

export default function AuthActivity() {
  const { authAction } = useAuth();
  if (!authAction) return null;
  return <div className="auth-activity-overlay"><div className="auth-activity-card" role="status" aria-live="polite" aria-atomic="true">
    <span className="auth-activity-icon"><LoaderCircle className="spin" size={30} aria-hidden="true"/></span>
    <strong>{authAction === 'login' ? 'Logging you in…' : 'Logging you out…'}</strong>
    <p>{authAction === 'login' ? 'Opening your KABARANGAY account.' : 'Ending your account session.'}</p>
    <div className="auth-activity-track" aria-hidden="true"><span/></div>
  </div></div>;
}
