import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

// Animate content only: navigation and scroll containers keep their position.
export default function PortalMotion() {
  const { pathname } = useLocation();
  useEffect(() => {
    // Authentication screens choreograph their own card and field entrances.
    if (['/login', '/signup', '/admin/login', '/forgot-password'].includes(pathname)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const main = document.querySelector('main');
    if (!main?.animate) return;
    const animation = main.animate([{ opacity: 0.55 }, { opacity: 1 }], {
      duration: 240, easing: 'cubic-bezier(.2,.7,.2,1)',
    });
    return () => animation.cancel();
  }, [pathname]);
  return null;
}
