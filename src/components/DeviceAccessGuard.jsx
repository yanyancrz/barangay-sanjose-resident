import { Laptop, Smartphone } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { deviceAccessMessage, isMobileDevice } from '../utils/deviceAccess';
import './PWAInstallGuard.css';

export function DeviceAccessNotice({ workspace, children }) {
  const Icon = workspace ? Laptop : Smartphone;
  return <main className="pwa-install-screen">
    <section className="pwa-install-card" aria-labelledby="device-access-title">
      <Icon size={38} aria-hidden="true"/>
      <h1 id="device-access-title">{workspace ? 'Open on a desktop' : 'Open on a mobile device'}</h1>
      <p>{deviceAccessMessage(workspace)}</p>
      {children}
    </section>
  </main>;
}

export default function DeviceAccessGuard({ children }) {
  const { pathname } = useLocation();
  if (import.meta.env.DEV || /^\/forgot-password\/?$/i.test(pathname)) return children;
  if (pathname === '/' && !isMobileDevice()) return <Navigate to="/admin/login" replace/>;

  const workspace = /^\/admin(?:\/|$)/i.test(pathname);
  if (!deviceAccessMessage(workspace)) return children;

  return <DeviceAccessNotice workspace={workspace}>
    <Link className="button secondary" to={workspace ? '/login' : '/admin/login'}>
      {workspace ? 'Go to resident login' : 'Go to admin and staff login'}
    </Link>
  </DeviceAccessNotice>;
}
