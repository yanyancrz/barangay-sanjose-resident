import { LogoutLabel } from './components/AuthActivity';
import { useEffect, useState } from 'react';
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import * as Icons from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { useRequests } from './context/RequestContext';
import { documentService } from './services/documentService';
import DynamicForm from './components/DynamicForm';
import barangayLogo from './assets/barangay-san-jose.png';
import AuthPage from './pages/AuthPages';
import ForgotPassword from './pages/ForgotPassword';
import Registration from './pages/Registration';
import ResidentProfile from './pages/ResidentProfile';

import AdminApp from './pages/AdminApp';
import HelpService, { HelpChat } from './pages/HelpService';
import { ResidentRequests, ResidentRequestDetail } from './pages/ResidentRequests';
import ResidentNotifications from './components/ResidentNotifications';
import { StatusBadge } from './components/RequestSummary';
import { DeviceAccessNotice } from './components/DeviceAccessGuard';
import { deviceAccessMessage, isWorkspaceAccount } from './utils/deviceAccess';
const { ArrowUpRight, ArrowRight, LayoutDashboard, Files, ClipboardList, UserRound, CircleHelp, Bell, ChevronRight, Search, Clock3, CheckCheck, CircleCheck, FileText, Info, Plus, CalendarDays, ShieldCheck, HeartHandshake, Check } = Icons;
const date = value => new Date(value).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
function Badge({ status }) { return <StatusBadge status={status}/>; }
function DocIcon({ name, ...props }) { const Icon = Icons[name] || FileText; return <Icon {...props}/>; }
function App() {
  const [helpChatOpen, setHelpChatOpen] = useState(false);
  const [catalog, setCatalog] = useState(null); const [failed, setFailed] = useState(false); const [notifications, setNotifications] = useState(false);
  const { user, account, isWorkspace, isAuthenticated, loading, profileComplete, logout, isLoggingOut } = useAuth();
  const { requests } = useRequests();
  const location = useLocation();
  const [logoutFailure, setLogoutFailure] = useState('');
  useEffect(() => { let active=true; setCatalog(null); setFailed(false); if(isAuthenticated) documentService.getDocumentTypes().then(types=>{if(active)setCatalog(types);}).catch(()=>{if(active)setFailed(true);}); return()=>{active=false;}; }, [isAuthenticated, account?.id]);
  useEffect(() => { setNotifications(false); window.scrollTo(0, 0); }, [location.pathname]);
  const nav = [['/', LayoutDashboard, 'Dashboard'], ['/documents', Files, 'Request a Document'], ['/requests', ClipboardList, 'My Requests'], ['/profile', UserRound, 'My Profile']];
  // Resolve session state before rendering components that read resident details.
  if (loading) return <div className="session-loading" role="status">Loading your account…</div>;
  if (isAuthenticated && deviceAccessMessage(isWorkspaceAccount(account))) {
    return <DeviceAccessNotice workspace={isWorkspaceAccount(account)}>
      <button type="button" className="button secondary" onClick={signOut} disabled={isLoggingOut}><LogoutLabel/></button>
      {logoutFailure && <p className="error" role="alert">{logoutFailure}</p>}
    </DeviceAccessNotice>;
  }
  if (location.pathname === '/register') return <Navigate to="/signup" replace/>;
  if (location.pathname === '/forgot-password') return isAuthenticated ? <Navigate to={isWorkspace ? '/admin' : profileComplete ? '/' : '/setup-profile'} replace/> : <ForgotPassword/>;
  if (location.pathname === '/login' || location.pathname === '/signup' || location.pathname === '/admin/login') {
    if (isAuthenticated) return <Navigate to={isWorkspace ? '/admin' : profileComplete ? '/' : '/setup-profile'} replace/>;
    return <AuthPage key={location.pathname} signup={location.pathname === '/signup'} admin={location.pathname === '/admin/login'}/>;
  }
  if (!isAuthenticated || !user) return <Navigate to={location.pathname.startsWith('/admin') ? '/admin/login' : '/login'} replace/>;
  if (location.pathname.startsWith('/admin')) return isWorkspace ? <AdminApp/> : <div className="panel"><h1>Admin access required</h1><p>Your account does not have permission to open this area.</p><Link to="/">Back to resident portal</Link></div>;
  if (isWorkspace) return <Navigate to="/admin" replace/>;
  if (location.pathname === '/setup-profile') return profileComplete ? <Navigate to="/" replace/> : <Registration/>;
  if (!profileComplete) return <Navigate to="/setup-profile" replace/>;

  async function signOut() {
    setLogoutFailure('');
    try { await logout(); }
    catch { setLogoutFailure('Could not sign out. Please try again.'); }
  }
  return <div className="app"><a className="skip-link" href="#main">Skip to content</a>
    <aside className="sidebar"><Link to="/" className="brand"><span className="brand-mark"><img src={barangayLogo} alt="Barangay San Jose logo" width="44" height="44"/></span><span>KABARANGAY<small>BARANGAY SAN JOSE</small></span></Link><div className="portal-label">RESIDENT PORTAL</div><nav>{nav.map(([to, Icon, label]) => <NavLink end={to === '/'} key={to} to={to}><Icon size={20}/>{label}{to === '/requests' && <span className="nav-count">{requests.length}</span>}</NavLink>)}</nav><div className="sidebar-help"><span className="help-icon"><HeartHandshake size={23}/></span><h3>Here to help you.</h3><p>Need a hand with your request? We’re happy to guide you.</p><Link to="/help">Visit help center <ArrowUpRight size={16}/></Link></div><div className="sidebar-bottom"><button type="button" className="portal-logout" onClick={signOut} disabled={isLoggingOut} aria-busy={isLoggingOut}><LogoutLabel/></button><NavLink to="/help"><CircleHelp size={20}/>Help & Support</NavLink><div className="resident"><span className="avatar">{user.profilePhotoUrl ? <img src={user.profilePhotoUrl} alt=""/> : user.fullName.split(' ').map(n => n[0]).slice(0, 2).join('')}</span><div><strong>{user.fullName}</strong><small>Resident account</small></div><Link to="/profile" aria-label="View profile"><ChevronRight size={18}/></Link></div></div></aside>
    <div className={`workspace ${location.pathname === "/documents" ? "document-catalog-workspace" : ""}`}><header className="topbar"><div><Link to="/" className="mobile-brand" aria-label="KABARANGAY home"><img src={barangayLogo} alt="Barangay San Jose logo" width="34" height="34"/></Link><span className="breadcrumb"><span className="breadcrumb-root">Resident Portal</span><ChevronRight className="breadcrumb-divider" size={14}/> <strong>{location.pathname === '/' ? 'Dashboard' : location.pathname.startsWith('/documents') ? 'Document Services' : location.pathname.startsWith('/requests') ? 'My Requests' : location.pathname === '/profile' ? 'My Profile' : 'Help & Support'}</strong></span></div><div className="topbar-right"><ResidentNotifications/></div></header>
    <main id="main">{logoutFailure && <p className="error" role="alert">{logoutFailure}</p>}{failed ? <div className="panel"><h1>Unable to load document services</h1><button className="button primary" onClick={() => window.location.reload()}>Try again</button></div> : !catalog ? <p role="status">Loading document services…</p> : <Routes><Route path="/" element={<Dashboard catalog={catalog}/>}/><Route path="/documents" element={<Documents catalog={catalog}/>}/><Route path="/documents/:documentId" element={<RequestDocument catalog={catalog}/>}/><Route path="/requests" element={<ResidentRequests/>}/><Route path="/requests/:requestId" element={<ResidentRequestDetail/>}/><Route path="/schedule" element={<Navigate to="/requests" replace/>}/><Route path="/profile" element={<ResidentProfile/>}/><Route path="/help" element={<HelpService catalog={catalog} onOpenChat={() => setHelpChatOpen(true)}/>}/><Route path="*" element={<div className="panel"><h1>Page not found</h1><Link className="button primary" to="/">Back to dashboard</Link></div>}/></Routes>}</main><footer><span>© {new Date().getFullYear()} KABARANGAY <span className="footer-divider">|</span> Barangay San Jose</span><span>Serbisyong Makatao, Barangay na Makabago!</span></footer></div>
    <HelpChat open={helpChatOpen} onOpen={() => setHelpChatOpen(true)} onClose={() => setHelpChatOpen(false)}/>
    <nav className="mobile-bottom-nav" aria-label="Resident navigation">{nav.map(([to, Icon, label]) => <NavLink key={to} to={to} end={to === "/"} aria-label={label}><Icon size={21} aria-hidden="true"/><span>{to === "/documents" ? "Documents" : to === "/requests" ? "Requests" : to === "/profile" ? "Profile" : label}</span></NavLink>)}</nav>
    </div>;
}
function Dashboard({ catalog }) {
  const { user } = useAuth(); const { requests, summary, error } = useRequests();
  const stats = [{ title: 'Total Requests', number: summary.totalRequests || 0, icon: FileText, className: 'blue', hint: 'All your document requests' }, { title: 'In Progress', number: summary.inProgress || 0, icon: Clock3, className: 'amber', hint: 'Being reviewed by the barangay' }, { title: 'Ready for Release', number: summary.readyForPickup || 0, icon: CircleCheck, className: 'green', hint: 'Your documents are ready' }, { title: 'Released', number: summary.released || 0, icon: CheckCheck, className: 'purple', hint: 'Successfully released' }];
  return <><div className="page-heading"><div><div className="eyebrow">YOUR BARANGAY, WITHIN REACH</div><h1>Magandang araw, {user.fullName.split(' ')[0]}! <span className="wave">☀</span></h1><p>Welcome back. Let’s take care of your barangay documents.</p></div><span className="today"><CalendarDays size={16}/>{date(new Date())}</span></div>
  <section className="hero"><div className="hero-copy"><div className="hero-pill"><span/>ONLINE RESIDENT SERVICES</div><h2>Less waiting.<br/>More time for what matters.</h2><p>Request your barangay documents from the comfort of your home. Simple, convenient, and a little closer to you.</p><Link className="button white" to="/documents">Request a Document <ArrowRight size={18}/></Link><div className="hero-foot"><ShieldCheck size={15}/>Made for Barangay San Jose residents</div></div><div className="hero-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-dots"/><div className="document-art"><div className="art-logo"><img src={barangayLogo} alt="" width="30" height="30"/></div><div className="art-line short"/><div className="art-line"/><div className="art-divider"/><div className="art-line"/><div className="art-line medium"/><div className="art-line"/><div className="art-line medium"/><div className="art-signature">San Jose</div><div className="art-stamp"><Check size={30}/></div></div><div className="floating-check"><CircleCheck size={24}/><div><strong>A simpler way to request</strong><small>Your community, connected.</small></div></div><span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✦</span></div></section>
  {error && <p role="alert" className="error">{error}</p>}<section className="stats-grid">{stats.map(s => <Link to="/requests" className="stat-card" key={s.title}><div><span>{s.title}</span><strong>{s.number}</strong></div><span className={`stat-icon ${s.className}`}><s.icon size={23}/></span><small>{s.hint}</small></Link>)}</section>
  <div className="section-heading"><div><h2>What can we help you with?</h2><p>Choose a document to get started.</p></div><Link to="/documents">View all documents <ArrowRight size={16}/></Link></div><p className="swipe-hint"><ArrowRight size={14} aria-hidden="true"/>Swipe to explore documents</p><div className="quick-documents" role="region" aria-label="Choose a document. Swipe horizontally to explore." tabIndex={0}>{catalog.slice(0, 4).map(d => <Link to={`/documents/${d.id}`} className="quick-document" key={d.id}><span className="doc-icon"><DocIcon name={d.icon} size={24}/></span><ArrowUpRight className="card-arrow" size={18}/><h3>{d.name}</h3><p>{d.shortDescription}</p><span className="text-link">Request document <ArrowRight size={14}/></span></Link>)}</div>
  <div className="dashboard-bottom"><section className="panel recent-panel"><div className="section-heading"><div><h2>Recent requests</h2><p>A quick look at your latest activity.</p></div><Link to="/requests">View all <ArrowRight size={15}/></Link></div><RequestTable requests={requests.slice(0, 3)}/></section><section className="how-card"><span className="eyebrow">GETTING STARTED</span><h2>A few steps. You’re all set.</h2>{[['Choose your document', 'Find the certificate or ID you need.'], ['Fill in your information', 'Complete the form and review your details.'], ['Wait for an update', 'Track your request and pickup status.']].map(([title, text], i) => <div className="how-step" key={title}><b>{i + 1}</b><div><h3>{title}</h3><p>{text}</p></div></div>)}<Link to="/help">Learn how it works <ArrowUpRight size={16}/></Link></section></div></>;
}
function Documents({ catalog }) {
  const [query, setQuery] = useState(''); const filtered = catalog.filter(d => `${d.name} ${d.shortDescription}`.toLowerCase().includes(query.toLowerCase()));
  return <section className="documents-page" aria-label="Document services"><div className="documents-sticky-header"><PageTitle title="Request a document" subtitle="Find the document you need. We’ll guide you through the next steps."/><div className="catalog-toolbar"><label className="search"><Search size={19}/><input aria-label="Search documents" placeholder="Search for a document…" value={query} onChange={e => setQuery(e.target.value)}/></label><span className="muted">{filtered.length} document services</span></div></div><div className="document-list-scroll" role="region" aria-label="Available documents" tabIndex={0}><div className="catalog-grid">{filtered.map(d => <Link className="quick-document" key={d.id} to={`/documents/${d.id}`}><span className="doc-icon"><DocIcon name={d.icon} size={25}/></span><ArrowUpRight className="card-arrow" size={18}/><h2>{d.name}</h2><p>{d.shortDescription}</p>{d.formTemplatePending && <span className="template-label">Provisional form</span>}<span className="text-link">Start request <ArrowRight size={15}/></span></Link>)}</div>{!filtered.length && <div className="empty-state"><Search/><h2>No matching documents</h2><p>Try a different document name.</p><button className="button secondary" onClick={() => setQuery('')}>Clear search</button></div>}</div></section>;
}
function PageTitle({ title, subtitle }) { return <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div></div>; }
function RequestDocument({ catalog }) {
  const { documentId } = useParams(); const d = catalog.find(item => item.id === documentId); const { submit } = useRequests(); const navigate = useNavigate();
  if (!d) return <div className="panel"><h1>Document not found</h1><Link to="/documents">View documents</Link></div>;
  return <><Link to="/documents" className="back-link"><Icons.ArrowLeft size={16}/>All documents</Link><PageTitle title={d.name} subtitle={d.shortDescription}/><div className="form-layout"><div><DynamicForm key={d.id} document={d} onSubmit={async (values,attachments) => { const request = await submit({ documentId: d.id, documentName: d.name, values, attachments }); navigate(`/requests/${request.id}`, { state: { submitted: true } }); }}/></div><aside className="requirements panel"><span className="doc-icon"><DocIcon name={d.icon} size={25}/></span><h2>Before you begin</h2><p>Have your information ready for a smoother request.</p><h3>For barangay verification</h3><ul>{d.requirements.map(r => <li key={r}>{r}</li>)}</ul><div className="notice"><Info size={18}/><span>These are general reminders. Official requirements, fees, and pickup schedules must be confirmed by barangay staff.</span></div><small>Your reference number and submission date are assigned by the server. Your profile reference documents will be linked to this request.</small></aside></div></>;
}
function RequestTable({ requests }) { return <div className="table-scroll"><table><thead><tr><th>DOCUMENT / REFERENCE</th><th>DATE REQUESTED</th><th>STATUS</th><th><span className="sr-only">Details</span></th></tr></thead><tbody>{requests.map(r => <tr key={r.id}><td><Link to={`/requests/${r.id}`} className="table-document"><span className="table-file"><FileText size={18}/></span><span><strong>{r.documentName}</strong><small>{r.referenceNumber}</small></span></Link></td><td>{date(r.submittedAt)}</td><td><Badge status={r.status}/></td><td><Link to={`/requests/${r.id}`} aria-label={`View ${r.id}`}><ChevronRight size={18}/></Link></td></tr>)}</tbody></table></div>; }
export default App;
