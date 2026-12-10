import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Plus, Search } from 'lucide-react';
import { useApiResource } from '../hooks/useApiResource';
import { RequestHistory, RequestValues, requestStatuses, StatusBadge, formatDate } from '../components/RequestSummary';
import { ResidentDocumentList } from '../components/ResidentDocuments';
import ClaimPeriod from '../components/ClaimPeriod';
import DynamicForm from '../components/DynamicForm';
import { documentService } from '../services/documentService';
import { useRequests } from '../context/RequestContext';
import RequestRequirementUpload from '../components/RequestRequirementUpload';

const pickupStatuses = ['Ready for Release', 'Ready to Print', 'Ready for Pickup'];

function ResidentPickupDetails({ request }) {
  if (request.status === 'Approved') {
    return <section className="notice">
      <h2>Approved and being prepared</h2>
      <p>Wait for the barangay's pickup confirmation before going to the office.</p>
    </section>;
  }
  if (!pickupStatuses.includes(request.status)) return <ClaimPeriod request={request} resident/>;

  return <>
    <ClaimPeriod request={request} resident/>
    <section className="notice">
      <h2>Ready to pick up</h2>
      <p>Your document is ready for release. Bring your identification and follow the payment instructions shown with your claim deadline.</p>
      <h3>Release schedule</h3>
      <p style={{ whiteSpace: 'pre-line' }}>{request.releaseSchedule?.trim() || 'Please contact the barangay office for current release hours.'}</p>
    </section>
  </>;
}

export function ResidentRequests(){const [q,setQ]=useState(''),[status,setStatus]=useState(''),[page,setPage]=useState(1);const r=useApiResource(`/requests?${new URLSearchParams({q,status,page})}`);return <><div className="page-heading"><div><h1>My requests</h1><p>Track your saved document requests and barangay updates.</p></div><Link className="button primary" to="/documents"><Plus size={18}/>New request</Link></div><div className="catalog-toolbar"><label className="search"><Search size={18}/><input aria-label="Search requests" placeholder="Search reference or document name…" value={q} onChange={e=>{setQ(e.target.value);setPage(1);}}/></label><select aria-label="Filter request status" value={status} onChange={e=>{setStatus(e.target.value);setPage(1);}}><option value="">All statuses</option>{requestStatuses.map(s=><option key={s}>{s}</option>)}</select></div>{r.error&&<p className="error" role="alert">{r.error}</p>}{r.loading?<p role="status">Loading requests…</p>:r.data&&<section className="panel requests-panel"><div className="table-scroll"><table><thead><tr><th>DOCUMENT / REFERENCE</th><th>SUBMITTED</th><th>STATUS</th><th/></tr></thead><tbody>{r.data.items.map(item=><tr key={item.id}><td><Link to={`/requests/${item.id}`} className="table-document"><span><strong>{item.documentName}</strong><small>{item.referenceNumber}</small></span></Link></td><td>{formatDate(item.submittedAt)}</td><td><StatusBadge status={item.status}/>{item.status==='Approved'&&<small style={{display:'block',marginTop:8,color:'#49331e'}}>Awaiting pickup confirmation</small>}</td><td><Link to={`/requests/${item.id}`} aria-label={`View ${item.referenceNumber}`}><ArrowRight size={17}/></Link></td></tr>)}</tbody></table></div>{!r.data.items.length&&<div className="empty-state"><h2>No requests found</h2><p>Try another search or start a new document request.</p></div>}<div className="resident-list-pagination"><span className="muted">{r.data.total} requests · Page {page}</span><div><button className="button secondary" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>Previous</button><button className="button secondary" disabled={page*20>=r.data.total} onClick={()=>setPage(p=>p+1)}>Next</button></div></div></section>}</>;}
export function ResidentRequestDetail(){const {requestId}=useParams();const [edit,setEdit]=useState(false);const navigate=useNavigate();const {refresh}=useRequests();const r=useApiResource(`/requests/${encodeURIComponent(requestId)}`,30000);useEffect(()=>{const refresh=()=>r.reload();window.addEventListener('resident-request-updated',refresh);return()=>window.removeEventListener('resident-request-updated',refresh);},[requestId]);if(r.loading)return <p role="status">Loading request…</p>;if(r.error)return <div className="panel"><p role="alert" className="error">{r.error}</p><button className="button secondary" onClick={r.reload}>Try again</button><Link className="back-link" to="/requests">My requests</Link></div>;if(!r.data)return null;const request=r.data;
return <><Link to="/requests" className="back-link"><ArrowLeft size={16}/>My requests</Link><div className="page-heading"><div><h1>{request.documentName}</h1><p>Reference: {request.referenceNumber}</p></div><StatusBadge status={request.status}/></div><ResidentPickupDetails request={request}/>{request.staffRemarks&&<div className="notice"><span><strong>Barangay staff remarks</strong><br/>{request.staffRemarks}</span></div>}{request.status==='Incomplete'&&<div className="panel" style={{marginBottom:22}}><h2>Some information needs attention</h2><p>Read the staff remarks, correct your request details, and resubmit for review.</p><button className="button primary" style={{marginTop:15}} onClick={()=>setEdit(!edit)}>{edit?'Cancel editing':'Edit and resubmit'}</button></div>}{edit?<DynamicForm key={request.version} document={request.formSnapshot} initialValues={request.values} onSubmit={async values=>{await documentService.resubmit(request.id,values,request.version);setEdit(false);r.reload();await refresh();navigate(`/requests/${request.id}`,{replace:true});}}/>:<><div className="detail-grid"><section className="panel"><h2>Submitted information</h2><p className="muted">Submitted {formatDate(request.submittedAt)}</p><RequestValues request={request}/></section><section className="panel"><h2>Request history</h2><RequestHistory history={request.history}/></section></div><section className="panel" style={{marginTop:22}}><h2>Attached reference documents</h2><p className="muted">These private files were linked to your request when it was submitted.</p><ResidentDocumentList documents={request.supportingDocuments}/></section><section className="panel" style={{marginTop:22}}><h2>Additional requirements</h2><ResidentDocumentList documents={request.additionalDocuments||[]} loadDocument={id=>documentService.attachment(request.id,id)}/></section>{["Pending","Incomplete"].includes(request.status)&&<RequestRequirementUpload request={request} onSaved={()=>{r.reload();refresh();}}/>}</>}</>;}
