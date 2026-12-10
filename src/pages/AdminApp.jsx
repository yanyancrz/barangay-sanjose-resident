import StaffAccounts from './StaffAccounts';
import { LogoutLabel } from '../components/AuthActivity';
import { Fragment, useEffect, useState } from 'react';
import { Link, NavLink, Route, Routes, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, BadgeCheck, BarChart3, CalendarDays, Clock3, PackageCheck, MessageSquare, Settings, ClipboardList, ClipboardPlus, ChevronDown, Download, Eye, LayoutDashboard, LogOut, RefreshCw, Search, ShieldCheck, UsersRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApiResource } from '../hooks/useApiResource';
import { requestResidentName, useRequestResidentNames } from '../hooks/useRequestResidentNames';
import { apiError } from '../services/api';
import { adminService } from '../services/adminService';
import ResidentDetailsPanel from '../components/ResidentDetailsPanel';
import { ResidentDocumentList } from '../components/ResidentDocuments';

import ClaimPeriod from '../components/ClaimPeriod';
import RequestReview from '../components/RequestReview';
import ReportExport from '../components/ReportExport';
import RequestReportModal from '../components/RequestReportModal';
import { buildExcelWorkbook, downloadReport, manilaReportDay } from '../utils/reportExport';
import DocumentPrint from '../components/DocumentPrint';
import AdminSettings from './AdminSettings';
import WalkInRequest, { WalkInTemplate } from './WalkInRequest';
import WalkInTemplates, { WalkInRecordViewer, WalkInReportModal } from './WalkInTemplates';
import { HelpInbox } from './HelpService';

import { formatDate, RequestHistory, RequestValues, requestStatuses, StatusBadge } from '../components/RequestSummary';
import logo from '../assets/barangay-san-jose.png';
import '../admin.css';
import './AdminDashboardCards.css';
import { AdminRequestNavigationProvider, AdminDocumentButtons, PendingRequestBadge, useAdminRequestNavigation } from '../components/AdminRequestNavigation';

function Remote({resource,children}){if(resource.loading)return <div className="panel admin-loading" role="status">Loading records…</div>;if(resource.error)return <div className="panel" role="alert"><p className="error">{resource.error}</p><button className="button secondary" onClick={resource.reload}>Try again</button></div>;return resource.data?children(resource.data):null;}
function Heading({title,subtitle,children}){return <div className="admin-heading"><div><span className="eyebrow">BARANGAY ADMINISTRATION</span><h1>{title}</h1><p>{subtitle}</p></div>{children}</div>;}
function Pagination({data,onPage}){return <div className="admin-pagination"><span>{data.total} records · Page {data.page} of {Math.max(1,Math.ceil(data.total/data.pageSize))}</span><div><button className="button secondary" disabled={data.page<=1} onClick={()=>onPage(data.page-1)}>Previous</button><button className="button secondary" disabled={data.page*data.pageSize>=data.total} onClick={()=>onPage(data.page+1)}>Next</button></div></div>;}
export function AdminRequestTable({items=[]}){const {names,retry}=useRequestResidentNames(items);return items.length?<div className="table-scroll"><table className="admin-request-table"><thead><tr><th>REFERENCE / DOCUMENT</th><th>RESIDENT</th><th>SUBMITTED</th><th>STATUS</th><th/></tr></thead><tbody>{items.map(request=><tr key={request.id}><td><Link to={`/admin/requests/${request.id}`}><strong>{request.documentName}</strong><small>{request.referenceNumber}{request.isWalkIn ? ' · Walk-in' : ' · Online'}</small></Link></td><td className="request-resident-name">{requestResidentName(request) || names[request.residentId]?.name || (names[request.residentId]?.error ? <><span>Could not load name</span><button type="button" className="resident-name-retry" onClick={retry}>Try again</button></> : names[request.residentId]?.missing ? 'Profile not completed' : request.residentId ? 'Loading resident?' : 'Resident not linked')}</td><td>{formatDate(request.submittedAt)}</td><td><StatusBadge status={request.status}/></td><td><Link aria-label={`Review ${request.referenceNumber}`} to={`/admin/requests/${request.id}`}><ArrowRight size={17}/></Link></td></tr>)}</tbody></table></div>:<div className="admin-empty">No document requests found.</div>;}
export default function AdminApp(){return <AdminRequestNavigationProvider><AdminLayout/></AdminRequestNavigationProvider>;}
function AdminLayout(){const {counts}=useAdminRequestNavigation();const helpUnread=useApiResource('/admin/help/threads/unread-count',15000);const {account,isAdmin,logout,isLoggingOut}=useAuth();const navigate=useNavigate();const [failure,setFailure]=useState('');const [expanded,setExpanded]=useState({online:false,walkin:false});const nav=[['/admin',LayoutDashboard,'Dashboard'],['/admin/residents',UsersRound,'Residents'],['/admin/requests',ClipboardList,'Online Requests'],['/admin/walk-in',ClipboardPlus,'Walk-in'],['/admin/settings',Settings,'Settings'],['/admin/help',MessageSquare,'Help Service'],['/admin/reports',BarChart3,'Reports'],...(isAdmin?[['/admin/staff',UsersRound,'Manage Staff Accounts']]:[])];return <div className="admin-shell"><aside className="admin-sidebar"><Link className="admin-brand" to="/admin"><img src={logo} alt="Barangay San Jose logo"/><span>KABARANGAY<small>ADMIN WORKSPACE</small></span></Link><nav aria-label="Admin navigation">{nav.map(([to,Icon,label])=><Fragment key={to}><NavLink end={to==='/admin'} to={to} aria-expanded={to==='/admin/requests'?expanded.online:to==='/admin/walk-in'?expanded.walkin:undefined} onClick={to==='/admin/requests'?()=>setExpanded(value=>({...value,online:!value.online})):to==='/admin/walk-in'?()=>setExpanded(value=>({...value,walkin:!value.walkin})):undefined}><Icon size={20}/>{label}{(to==='/admin/requests'||to==='/admin/walk-in')&&<ChevronDown size={16} className={'admin-nav-chevron '+(to==='/admin/requests'?(expanded.online?'expanded':''):(expanded.walkin?'expanded':''))}/>} {to==='/admin/requests'&&<PendingRequestBadge count={counts?.totalPending}/>}{to==='/admin/help'&&helpUnread.data?.unreadCount>0&&<span className="help-unread-count" aria-label={helpUnread.data.unreadCount+' unread concerns'}>{helpUnread.data.unreadCount}</span>}</NavLink>{to==='/admin/requests'&&expanded.online&&<AdminDocumentButtons sidebar/>}{to==='/admin/walk-in'&&expanded.walkin&&<div className='admin-walkin-subnav'><NavLink end to='/admin/walk-in'>Form</NavLink><NavLink to='/admin/walk-in/templates'>Templates</NavLink><NavLink to='/admin/walk-in/history'>History</NavLink></div>}</Fragment>)}</nav><div className="admin-sidebar-foot"><ShieldCheck size={21}/><strong>{account.username}</strong><span>{isAdmin?'Administrator':'Staff account'}</span><button disabled={isLoggingOut} aria-busy={isLoggingOut} onClick={async()=>{try{await logout();navigate('/admin/login',{replace:true});}catch(error){setFailure(apiError(error));}}}><LogoutLabel/></button></div></aside><div className="admin-workspace"><header className="admin-topbar"><span><ShieldCheck size={17}/>Administrative services</span><span>Barangay San Jose · Rodriguez, Rizal</span></header><main className="admin-content">{failure&&<p role="alert" className="error">{failure}</p>}<Routes><Route path="/admin" element={<AdminDashboard/>}/><Route path="/admin/residents" element={<Residents/>}/><Route path="/admin/residents/:residentId" element={<Resident/>}/><Route path="/admin/requests" element={<AdminRequests/>}/><Route path="/admin/requests/walk-in" element={<Navigate to="/admin/walk-in" replace/>}/><Route path="/admin/walk-in" element={<WalkInRequest/>}/><Route path="/admin/walk-in/templates" element={<WalkInTemplates/>}/><Route path="/admin/walk-in/history" element={<WalkInHistory/>}/><Route path="/admin/walk-in/:requestId/template" element={<WalkInTemplate/>}/><Route path="/admin/requests/:requestId" element={<AdminRequest/>}/><Route path="/admin/staff" element={isAdmin?<StaffAccounts/>:<Navigate to="/admin" replace/>}/><Route path="/admin/settings" element={<AdminSettings/>}/><Route path="/admin/help" element={<><Heading title="Help Service" subtitle="Read and respond to resident concerns."/><HelpInbox staff refreshUnread={helpUnread.reload}/></>}/><Route path="/admin/scheduling" element={<Navigate to="/admin/settings" replace/>}/><Route path="/admin/reports" element={<Reports/>}/><Route path="*" element={<div className="panel"><h1>Page not found</h1><Link to="/admin">Back to Admin dashboard</Link></div>}/></Routes></main><footer className="admin-footer">KABARANGAY · Administrative workspace · Asia/Manila</footer></div></div>;}
 function AdminDashboard() {
  const resource = useApiResource('/admin/dashboard');
  return <>
    <Heading title="Dashboard" subtitle="Resident services and document requests at a glance."><button className="button secondary" onClick={resource.reload}><RefreshCw size={16}/>Refresh</button></Heading>
    <Remote resource={resource}>{data => {
      const cards = [
        ['Registered Residents', data.residents.registeredResidents, UsersRound, 'residents', '/admin/residents'],
        ['Total Requests', data.counts.totalRequests, ClipboardList, 'requests', '/admin/requests'],
        ['Pending Requests', data.counts.pendingRequests, Clock3, 'pending', '/admin/requests?status=Pending'],
        ['Approved Requests', data.counts.approvedRequests, BadgeCheck, 'approved', '/admin/requests?status=Approved'],
        ['Released Documents', data.counts.releasedDocuments, PackageCheck, 'released', '/admin/requests?status=Released'],
        ["Today's Requests", data.counts.todayRequests, CalendarDays, 'today', '/admin/requests?today=true'],
      ];
      return <>
        <div className="admin-metrics admin-dashboard-metrics">
          {cards.map(([label, value, Icon, tone, to]) => <Link to={to} className={'panel admin-metric dashboard-metric-' + tone} key={label}>
            <div className="dashboard-metric-top"><span className="dashboard-metric-icon"><Icon size={22} aria-hidden="true"/></span><ArrowUpRight className="dashboard-metric-arrow" size={18} aria-hidden="true"/></div>
            <span>{label}</span>
            <strong>{Number(value || 0).toLocaleString('en-PH')}</strong>
          </Link>)}
        </div>
        <p className="admin-count-note">Registered residents includes verified accounts still completing profile setup; {Number(data.residents.completedProfiles || 0)} have a saved profile. Admin accounts are excluded. Today uses Asia/Manila.</p>
        <section className="panel"><div className="section-heading"><h2>Recent document requests</h2><Link to="/admin/requests">View all<ArrowRight size={15}/></Link></div><AdminRequestTable items={data.recent}/></section>
        <section className="panel admin-section"><h2>Most requested documents</h2><Bars items={data.mostRequested} nameKey="documentName"/></section>
      </>;
    }}</Remote>
  </>;
} 
function Residents(){const [q,setQ]=useState(''),[page,setPage]=useState(1);const r=useApiResource(`/admin/residents?${new URLSearchParams({q,page})}`); 
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');

  async function exportResidents() {
    setExporting(true);
    setExportError('');
    try {
      const rows = [['Resident', 'Email', 'Resident ID', 'Registered', 'Profile setup']];
      let result;
      let exportPage = 1;
      do {
        result = await adminService.residents(q, exportPage);
        for (const person of result.items) {
          rows.push([person.fullName, person.email, person.residentId, formatDate(person.registeredAt),
            Number(person.hasProfile) ? 'Profile saved' : 'Not yet completed']);
        }
        exportPage++;
      } while (result.page * result.pageSize < result.total);

      const workbook = buildExcelWorkbook([{ title: 'Residents', rows }]);
      downloadReport(workbook, `kabarangay-residents-${manilaReportDay(new Date())}.xlsx`);
    } catch (error) {
      setExportError(apiError(error));
    } finally {
      setExporting(false);
    }
  }

  return <><Heading title="Residents" subtitle="View resident information and their submitted reference documents.">
      <button type="button" className="button secondary" onClick={exportResidents} disabled={exporting || r.loading || Boolean(r.error) || !r.data?.total}>
        <Download size={17}/>{exporting ? 'Exporting...' : 'Export Excel'}
      </button>
    </Heading>
    {exportError && <p role="alert" className="error">{exportError}</p>}<div className="admin-toolbar"><label className="search"><Search size={18}/><input placeholder="Search name, username, or resident ID…" aria-label="Search residents" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}}/></label><span className="muted">Registration requires no Admin approval.</span></div><Remote resource={r}>{data=><section className="panel">{data.items.length?<div className="table-scroll"><table><thead><tr><th>RESIDENT</th><th>RESIDENT ID</th><th>REGISTERED</th><th>PROFILE SETUP</th><th/></tr></thead><tbody>{data.items.map(person=><tr key={person.residentId}><td><Link to={`/admin/residents/${person.residentId}`}><strong>{person.fullName}</strong><small>{person.email}</small></Link></td><td><code>{person.residentId}</code></td><td>{formatDate(person.registeredAt)}</td><td>{Number(person.hasProfile)?'Profile saved':'Not yet completed'}</td><td><Link to={`/admin/residents/${person.residentId}`}>View<ArrowRight size={15}/></Link></td></tr>)}</tbody></table></div>:<div className="admin-empty">No residents match your search.</div>}<Pagination data={data} onPage={setPage}/></section>}</Remote></>;}
function Resident(){const {residentId}=useParams();const r=useApiResource(`/admin/residents/${encodeURIComponent(residentId)}`);return <><Link to="/admin/residents" className="back-link"><ArrowLeft size={16}/>All residents</Link><Heading title="Resident details" subtitle="Reference information only. There is no registration approval or rejection action."/><Remote resource={r}>{data=><><section className="panel"><div className="admin-resident-meta"><div><small>Username</small><strong>{data.account.username}</strong></div><div><small>Registered</small><strong>{formatDate(data.account.registeredAt)}</strong></div><div><small>Resident ID</small><code>{data.account.residentId}</code></div></div>{data.profile?<ResidentDetailsPanel resident={data.profile} loadDocument={id=>adminService.document(residentId,id)}/>:<div className="notice">This account has not completed profile setup yet. Email: {data.account.email}</div>}</section><ResidentHistory initial={data.requests} residentId={residentId}/></>}</Remote></>;}
function WalkInHistory(){const [q,setQ]=useState(''),[type,setType]=useState(''),[page,setPage]=useState(1),[selected,setSelected]=useState(''),[showReport,setShowReport]=useState(false);const types=useApiResource('/document-types');const query=new URLSearchParams({q,type,source:'walk-in',includeArchived:'true',page});const requests=useApiResource('/admin/requests?'+query);return <><Heading title="Walk-in History" subtitle="View recorded walk-in requests, print counts, and the staff or admin who processed them."><button className="button primary" onClick={()=>setShowReport(true)}><Download size={16}/>Generate Record</button></Heading>{showReport&&<WalkInReportModal onClose={()=>setShowReport(false)}/>}<div className="admin-toolbar"><label className="search"><Search size={18}/><input aria-label="Search walk-in history" placeholder="Search reference, document, or requester" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}}/></label><select aria-label="Walk-in document type" value={type} onChange={e=>{setType(e.target.value);setPage(1);}}><option value="">All document types</option>{types.data?.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></div><Remote resource={requests}>{data=><section className="panel walk-in-requests-table-panel"><div className="table-scroll"><table className="walk-in-requests-table"><thead><tr><th>DOCUMENT / REFERENCE</th><th>RESIDENT</th><th>DATE</th><th>PRINT COUNT</th><th>PROCESSED BY</th><th>RECORD</th></tr></thead><tbody>{data.items.map(item=><tr key={item.id}><td><strong>{item.documentName}</strong><small>{item.referenceNumber}{item.archivedAt?' · Removed from Templates':''}</small></td><td><strong>{item.requesterFullName}</strong><small>{item.requesterEmail||'Walk-in resident'}</small></td><td>{formatDate(item.submittedAt)}</td><td><strong>{item.printCount||0}</strong></td><td><span className={'walk-in-processor-role '+(item.processedByRole==='Admin'?'admin':item.processedByRole==='Staff'?'staff':'unknown')}>{item.processedByRole||'Role unavailable'}</span><small className="walk-in-processor-name">{item.processedBy||'Processor unavailable'}</small></td><td><button className="button secondary walk-in-view-template-button" onClick={()=>setSelected(item.id)}><Eye size={15}/>View record</button></td></tr>)}</tbody></table></div><Pagination data={data} onPage={setPage}/></section>}</Remote>{selected&&<WalkInRecordViewer requestId={selected} onClose={()=>setSelected('')}/>}</>;}
function ResidentHistory({initial,residentId}){const [page,setPage]=useState(1);const r=useApiResource(`/admin/requests?${new URLSearchParams({residentId,page})}`);return <section className="panel admin-section"><h2>Document request history</h2><Remote resource={r}>{data=><><AdminRequestTable items={data.items}/><Pagination data={data} onPage={setPage}/></>}</Remote></section>;}
 function AdminRequests() {
  const [showReport, setShowReport] = useState(false);
  const [params, setParams] = useSearchParams();
  const type = params.get('type') || '';
  const status = requestStatuses.includes(params.get('status')) ? params.get('status') : '';
  const today = params.get('today') === 'true';
  const source = 'online';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  useEffect(() => setPage(1), [type, status, today, source]);
  const types = useApiResource('/document-types');
  const filters = new URLSearchParams({ q, status, type, source, page });
  if (today) filters.set('today', 'true');
  const requests = useApiResource('/admin/requests?' + filters);
  function updateFilter(name, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value); else next.delete(name);
    setPage(1);
    setParams(next);
  }
  return <>
    <Heading title="Online Requests" subtitle="Review requests submitted through the resident portal.">
      <button className="button primary" type="button" onClick={() => setShowReport(true)}><BarChart3 size={17} aria-hidden="true"/> Generate report</button>
    </Heading>
    {showReport && <RequestReportModal onClose={() => setShowReport(false)}/>}
    <div className="admin-toolbar">
      <label className="search"><Search size={18}/><input aria-label="Search requests" placeholder="Search reference, document, or resident." value={q} onChange={event => { setQ(event.target.value); setPage(1); }}/></label>
      <select aria-label="Request status" value={status} onChange={event => updateFilter('status', event.target.value)}>
        <option value="">All statuses</option>{requestStatuses.map(item => <option key={item}>{item}</option>)}
      </select>
      <select aria-label="Document type" value={type} onChange={event => updateFilter('type', event.target.value)}>
        <option value="">All document types</option>{types.data?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
      <button type="button" className={'button secondary dashboard-today-filter' + (today ? ' is-active' : '')} aria-pressed={today} onClick={() => updateFilter('today', today ? '' : 'true')}>
        <CalendarDays size={17} aria-hidden="true"/> Today
      </button>
    </div>
    <Remote resource={requests}>{data => <section className="panel"><AdminRequestTable items={data.items}/><Pagination data={data} onPage={setPage}/></section>}</Remote>
  </>;
} 
const requestSections=[['submitted','Submitted Information'],['review','Review & Update'],['history','Status History']];
function AdminRequest(){
 const {requestId}=useParams();const [params,setParams]=useSearchParams();const r=useApiResource(`/admin/requests/${encodeURIComponent(requestId)}`,30000);
 const section=requestSections.some(([id])=>id===params.get('section'))?params.get('section'):'submitted';const index=requestSections.findIndex(([id])=>id===section);
 function choose(id,focus=false){const next=new URLSearchParams(params);if(id==='submitted')next.delete('section');else next.set('section',id);setParams(next,{replace:true});const button=document.getElementById('request-section-'+id);if(focus)button?.focus();button?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'});}
 function keys(e){let target;if(e.key==='ArrowRight')target=(index+1)%requestSections.length;else if(e.key==='ArrowLeft')target=(index+requestSections.length-1)%requestSections.length;else if(e.key==='Home')target=0;else if(e.key==='End')target=requestSections.length-1;else return;e.preventDefault();choose(requestSections[target][0],true);}
 return <div className="admin-request-page"><Link to="/admin/requests" className="back-link"><ArrowLeft size={16}/>All requests</Link><Remote resource={r}>{data=><>
  <Heading title={data.documentName} subtitle={data.referenceNumber + (data.isWalkIn ? ' · Walk-in' : '')}><StatusBadge status={data.status}/></Heading>
  <div id="request-section-tabs" className="admin-request-tabs" role="tablist" aria-label="Document request sections" onKeyDown={keys}>{requestSections.map(([id,label],i)=><button key={id} id={'request-section-'+id} role="tab" type="button" aria-selected={section===id} aria-controls={'request-panel-'+id} tabIndex={section===id?0:-1} onClick={()=>choose(id)}><span>{i+1}</span>{label}</button>)}</div>
  <div id="request-panel-submitted" className="admin-request-tabpanel admin-request-stack" role="tabpanel" aria-labelledby="request-section-submitted" hidden={section!=='submitted'}>
   <DocumentPrint key={data.id} request={data}/>
   <div className="admin-detail-grid"><div className="admin-request-column"><section className="panel admin-submitted-info"><h2>Submitted information</h2><p className="muted admin-request-meta">Submitted {formatDate(data.submittedAt)} {data.isWalkIn ? <span> · Walk-in requester {data.requesterFullName} · {data.requesterEmail || 'Email not provided'}</span> : <Link to={`/admin/residents/${data.residentId}`}>View resident {data.requesterFullName || 'details'}</Link>}</p>{data.formSnapshot?.formTemplatePending&&<div className="notice">This form is provisional and still needs barangay template confirmation.</div>}<RequestValues request={data}/></section></div>
   <div className="admin-request-column"><section className="panel admin-submitted-documents"><h2>Submitted supporting documents</h2><p className="muted">Private reference files linked to this request. Viewing a file is audited.</p><ResidentDocumentList documents={data.supportingDocuments} loadDocument={id=>adminService.document(data.residentId,id)}/><h3 className="admin-additional-title">Additional requirements</h3><ResidentDocumentList documents={data.additionalDocuments||[]} loadDocument={id=>adminService.attachment(data.id,id)}/></section></div></div>
  </div>
  <div id="request-panel-review" className="admin-request-tabpanel admin-request-stack admin-review-tab-content" role="tabpanel" aria-labelledby="request-section-review" hidden={section!=='review'}><ClaimPeriod request={data}/><RequestReview request={data} onSaved={updated=>updated?r.replaceData(updated):r.reload()}/></div>
  <div id="request-panel-history" className="admin-request-tabpanel admin-request-stack" role="tabpanel" aria-labelledby="request-section-history" hidden={section!=='history'}><section className="panel admin-status-history" aria-labelledby="status-history-title"><div className="schedule-section-heading"><h2 id="status-history-title">Status history</h2><button className="button secondary" onClick={r.reload}><RefreshCw size={16}/>Refresh history</button></div><RequestHistory history={data.history} timeline/></section></div>
  <div className="admin-request-section-footer"><button className="button secondary" disabled={index===0} onClick={()=>choose(requestSections[index-1][0])}><ArrowLeft size={16}/>Previous section</button><span>Section {index+1} of {requestSections.length}</span><button className="button secondary" disabled={index===requestSections.length-1} onClick={()=>choose(requestSections[index+1][0])}>Next section<ArrowRight size={16}/></button></div>
 </>}</Remote></div>;
}
function Bars({items=[],nameKey}){const max=Math.max(1,...items.map(item=>Number(item.total)));return items.length?<div className="admin-bars">{items.map((item,index)=><div key={index}><div><span>{item[nameKey]}</span><strong>{item.total}</strong></div><i><b style={{width:`${Number(item.total)/max*100}%`}}/></i></div>)}</div>:<p className="admin-empty">No requests in this period.</p>;}
function Reports(){const [period,setPeriod]=useState('daily'),[from,setFrom]=useState(manilaReportDay(new Date(Date.now()-29*86400000))),[to,setTo]=useState(manilaReportDay(new Date()));const r=useApiResource(`/admin/reports?${new URLSearchParams({period,from,to})}`);
return <><Heading title="Reports" subtitle="Request activity and released documents, using Asia/Manila dates.">{r.data&&<ReportExport data={r.data}/>}</Heading><div className="admin-toolbar admin-report-filters"><div className="field"><label htmlFor="report-period">Group requests by</label><select id="report-period" value={period} onChange={e=>setPeriod(e.target.value)}>{['daily','weekly','monthly','yearly'].map(s=><option key={s}>{s}</option>)}</select></div><div className="field"><label htmlFor="report-from">From</label><input id="report-from" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></div><div className="field"><label htmlFor="report-to">Through</label><input id="report-to" type="date" value={to} onChange={e=>setTo(e.target.value)}/></div></div><Remote resource={r}>{data=><><div className="admin-report-grid"><section className="panel"><h2>{period[0].toUpperCase()+period.slice(1)} requests</h2><Bars items={data.requests} nameKey="period"/></section><section className="panel"><h2>Request status summary</h2><Bars items={data.statusSummary} nameKey="status"/></section></div><section className="panel admin-section"><h2>Most requested documents</h2><Bars items={data.mostRequested} nameKey="documentName"/></section><section className="panel admin-section"><h2>Released documents</h2><p className="muted">Filtered by actual release date; other sections use submission date. Weekly groups start on Monday.</p>{data.released.length?<div className="table-scroll"><table><thead><tr><th>REFERENCE</th><th>DOCUMENT</th><th>RELEASED</th></tr></thead><tbody>{data.released.map(i=><tr key={i.referenceNumber}><td>{i.referenceNumber}</td><td>{i.documentName}</td><td>{formatDate(i.releasedAt)}</td></tr>)}</tbody></table></div>:<p className="admin-empty">No documents released in this range.</p>}</section></>}</Remote></>;}
