import { createContext, useContext, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api, apiError } from '../services/api';
import { useApiResource } from '../hooks/useApiResource';

const Context = createContext(null);
export function AdminRequestNavigationProvider({ children }) {
  const types = useApiResource('/document-types');
  const [counts, setCounts] = useState(null);
  const [error, setError] = useState('');
  const { pathname } = useLocation();
  useEffect(() => {
    const controller = new AbortController();
    let sequence = 0;
    const refresh = async () => {
      const current = ++sequence;
      try {
        const response = await api.get('/admin/requests/pending-counts', { signal: controller.signal });
        if (!controller.signal.aborted && current === sequence) { setCounts(response.data); setError(''); }
      } catch (failure) {
        if (!controller.signal.aborted && current === sequence) setError(apiError(failure));
      }
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    window.addEventListener('focus', refresh);
    window.addEventListener('admin-request-updated', refresh);
    return () => { controller.abort(); clearInterval(timer); window.removeEventListener('focus', refresh); window.removeEventListener('admin-request-updated', refresh); };
  }, [pathname]);
  return <Context.Provider value={{ types, counts, error }}>{children}</Context.Provider>;
}
export const useAdminRequestNavigation = () => useContext(Context);
export function PendingRequestBadge({ count }) {
  return Number(count) > 0 ? <span className="admin-pending-count" aria-label={`${count} pending requests`}>{count}</span> : null;
}
export function AdminDocumentButtons({ sidebar = false }) {
  const { types, counts, error } = useAdminRequestNavigation();
  const location = useLocation();
  const selected = new URLSearchParams(location.search).get('type') || '';
  const pending = Object.fromEntries((counts?.items || []).map(item => [item.documentId, item.pending]));
  const items = [{ id: '', name: 'All documents' }, ...(types.data || [])];
  return <div className={sidebar ? 'admin-document-subnav' : 'admin-document-buttons'} aria-label="Document request categories">
    {items.map(type => <Link key={type.id} to={`/admin/requests${type.id ? `?type=${encodeURIComponent(type.id)}` : ''}`} className={location.pathname === '/admin/requests' && selected === type.id ? 'selected' : ''} aria-current={location.pathname === '/admin/requests' && selected === type.id ? 'page' : undefined}>
      <span>{type.name}</span><PendingRequestBadge count={type.id ? pending[type.id] : counts?.totalPending}/>
    </Link>)}
    {!sidebar && <p className="admin-pending-help">Numbers show pending requests. Opening a request does not clear its indicator; save an Admin decision to update its status.</p>}
    {!sidebar && (error || types.error) && <p role="alert" className="error">{error || types.error} Pending counts may be out of date.</p>}
  </div>;
}
