import { useEffect, useRef, useState } from 'react';
import { CalendarRange, Check, Copy, Download, FileSpreadsheet, FileText, LoaderCircle, Printer, Search, Trash2, X } from 'lucide-react';
import { useApiResource } from '../hooks/useApiResource';
import { formatDate } from '../components/RequestSummary';
import WalkInAlert from '../components/WalkInAlert';
import DocumentPrint from '../components/DocumentPrint';
import { adminService } from '../services/adminService';
import { api, apiError } from '../services/api';
import { exportReportFile, manilaReportDay } from '../utils/reportExport';
import '../components/RequestReportModal.css';
import './WalkInTemplates.css';

export default function WalkInTemplates() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [busyId, setBusyId] = useState('');
  const [failure, setFailure] = useState('');
  const documents = useApiResource('/document-types');
  const query = new URLSearchParams({ q, type, source: 'walk-in', page });
  const requests = useApiResource('/admin/requests?' + query);

  function removeFromTemplates(request) { setFailure(''); setPendingDelete(request); }

  async function confirmRemoveFromTemplates() {
    const request = pendingDelete;
    if (!request) return;
    setBusyId(request.id); setFailure('');
    try { await api.delete(`/admin/requests/${encodeURIComponent(request.id)}/walk-in`); requests.reload(); window.dispatchEvent(new Event('admin-request-updated')); setPendingDelete(null); }
    catch (error) { setFailure(apiError(error, 'Could not remove this walk-in template.')); }
    finally { setBusyId(''); }
  }

  return <div className="walk-in-template-page">
    <header className="admin-heading"><div><h1>Walk-in Templates</h1><p>Open the filled document template for a walk-in request to review, print, or save as PDF.</p></div></header>
    <div className="admin-toolbar">
      <label className="search"><Search size={18}/><input aria-label="Search walk-in requests" placeholder="Search reference, document, or requester" value={q} onChange={event => { setQ(event.target.value); setPage(1); }}/></label>
      <select aria-label="Document type" value={type} onChange={event => { setType(event.target.value); setPage(1); }}><option value="">All document types</option>{documents.data?.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
    </div>
    {failure && !pendingDelete && <WalkInAlert title="Could not remove the template" onDismiss={() => setFailure('')}>{failure}</WalkInAlert>}
    {requests.loading && <p className="panel" role="status">Loading walk-in requests...</p>}
    {requests.error && <WalkInAlert title="Could not load walk-in templates" action={<button className="button secondary" onClick={requests.reload}>Try again</button>}>{requests.error}</WalkInAlert>}
    {requests.data && <>
      {requests.data.items.length ? <section className="panel walk-in-requests-table-panel"><div className="table-scroll"><table className="walk-in-requests-table"><thead><tr><th>DOCUMENT / REFERENCE</th><th>RESIDENT</th><th>REQUESTED</th><th>PROCESSED BY</th><th/></tr></thead><tbody>{requests.data.items.map(request => <tr key={request.id}>
        <td><strong>{request.documentName}</strong><small>{request.referenceNumber}</small></td>
        <td><strong>{request.requesterFullName}</strong><small>{request.requesterEmail || 'Walk-in resident'}</small></td>
        <td>{formatDate(request.submittedAt)}</td>
        <td><span className={'walk-in-processor-role ' + (request.processedByRole === 'Admin' ? 'admin' : request.processedByRole === 'Staff' ? 'staff' : 'unknown')}>{request.processedByRole || 'Role unavailable'}</span><small className="walk-in-processor-name">{request.processedBy || 'Processor unavailable'}</small></td>
        <td><div className="walk-in-row-actions"><button className="button secondary walk-in-view-template-button" type="button" onClick={() => setSelected(request.id)}><FileText size={15}/>View</button><button className="button secondary walk-in-delete-button" type="button" disabled={busyId === request.id} onClick={() => removeFromTemplates(request)} aria-label={`Delete ${request.referenceNumber} from Templates`}>{busyId === request.id ? <LoaderCircle className="spin" size={15}/> : <Trash2 size={15}/>}<span>Delete</span></button></div></td>
      </tr>)}</tbody></table></div></section> : <div className="panel admin-empty">No walk-in requests match these filters.</div>}
      <div className="admin-pagination"><span>{requests.data.total} requests · Page {requests.data.page} of {Math.max(1, Math.ceil(requests.data.total / requests.data.pageSize))}</span><div><button className="button secondary" disabled={requests.data.page <= 1} onClick={() => setPage(value => value - 1)}>Previous</button><button className="button secondary" disabled={requests.data.page * requests.data.pageSize >= requests.data.total} onClick={() => setPage(value => value + 1)}>Next</button></div></div>
    </>}
    {selected && <WalkInRequestTemplate requestId={selected} onClose={() => setSelected(null)}/>}
    {pendingDelete && <WalkInArchiveDialog request={pendingDelete} busy={busyId === pendingDelete.id} error={failure} onClose={() => { if (!busyId) { setPendingDelete(null); setFailure(''); } }} onConfirm={confirmRemoveFromTemplates}/>}
  </div>;
}

function WalkInArchiveDialog({ request, busy, error, onClose, onConfirm }) {
  const dialog = useRef(null);
  useEffect(() => { if (!dialog.current.open) dialog.current.showModal(); }, []);
  return <dialog ref={dialog} className="walk-in-archive-dialog" aria-labelledby="walk-in-archive-title" onCancel={event => { event.preventDefault(); if (!busy) { dialog.current.close(); onClose(); } }} onClose={onClose}>
    <div className="walk-in-archive-dialog-inner"><button type="button" className="walk-in-archive-close" aria-label="Close" disabled={busy} onClick={() => dialog.current.close()}><X size={19}/></button><span className="walk-in-archive-icon"><Trash2 size={22}/></span><h2 id="walk-in-archive-title">Remove this template?</h2><p><strong>{request.documentName}</strong> for {request.requesterFullName} will be removed from Templates. Its record and attachments will remain in Walk-in History.</p>{error && <WalkInAlert title="Could not remove the template">{error}</WalkInAlert>}<div className="walk-in-archive-actions"><button className="button secondary" disabled={busy} onClick={() => dialog.current.close()}>Cancel</button><button className="button danger" disabled={busy} onClick={onConfirm}>{busy ? <LoaderCircle className="spin" size={16}/> : <Trash2 size={16}/>}Remove from Templates</button></div></div>
  </dialog>;
}

function WalkInRequestTemplate({ requestId, onClose }) {
  const request = useApiResource('/admin/requests/' + encodeURIComponent(requestId));
  if (request.loading) return <div className="walk-in-filled-template-view panel" role="status">Loading the submitted request and its template...</div>;
  if (request.error) return <div className="walk-in-filled-template-view"><WalkInAlert title="Could not load request" action={<><button className="button secondary" onClick={request.reload}>Try again</button><button className="button secondary" onClick={onClose}>Close</button></>}>{request.error}</WalkInAlert></div>;
  if (!request.data?.isWalkIn) return <WalkInAlert title="Request unavailable" action={<button className="button secondary" onClick={onClose}>Close</button>}>This is not a walk-in request.</WalkInAlert>;
  if (['id-new', 'id-renewal'].includes(request.data.documentId)) return <BarangayIdDetails request={request.data} onClose={onClose}/>;
  return <div className="walk-in-filled-template-view"><div className="walk-in-filled-template-heading"><div><h2>{request.data.documentName}</h2><p>{request.data.referenceNumber} · {request.data.requesterFullName}</p></div><button className="button secondary" onClick={onClose}>Close template</button></div><DocumentPrint key={request.data.id} request={request.data} initiallyOpen/></div>;
}

export function WalkInRecordViewer({ requestId, onClose }) {
  const request = useApiResource('/admin/requests/' + encodeURIComponent(requestId));
  if (request.loading) return <div className="walk-in-filled-template-view panel" role="status">Loading walk-in record...</div>;
  if (request.error) return <div className="walk-in-filled-template-view"><WalkInAlert title="Could not load walk-in record" action={<><button className="button secondary" onClick={request.reload}>Try again</button><button className="button secondary" onClick={onClose}>Close</button></>}>{request.error}</WalkInAlert></div>;
  if (!request.data?.isWalkIn) return <WalkInAlert title="Record unavailable" action={<button className="button secondary" onClick={onClose}>Close</button>}>This record is not a walk-in request.</WalkInAlert>;
  if (['id-new', 'id-renewal'].includes(request.data.documentId)) return <BarangayIdDetails request={request.data} onClose={onClose}/>;
  return <WalkInReadOnlyDetails request={request.data} onClose={onClose}/>;
}

function WalkInReadOnlyDetails({ request, onClose }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const entries = Object.entries(request.values || {}).filter(([, value]) => value !== null && value !== undefined && value !== '').map(([key, value]) => [key.replace(/([A-Z])/g, ' $1').replace(/^./, letter => letter.toUpperCase()), Array.isArray(value) ? value.join(', ') : String(value)]);
  return <dialog ref={dialog} className="barangay-id-details-dialog" aria-labelledby="walk-in-readonly-title" onCancel={onClose} onClose={onClose}><div className="barangay-id-details-dialog-inner"><header className="barangay-id-modal-header"><div><span className="barangay-id-modal-eyebrow">WALK-IN HISTORY · VIEW ONLY</span><h2 id="walk-in-readonly-title">{request.documentName}</h2><p>{request.referenceNumber} · {request.requesterFullName}</p></div><button className="barangay-id-modal-close" aria-label="Close record" onClick={() => dialog.current?.close()}><X size={20}/></button></header><div className="walk-in-history-record-summary"><span>Submitted {formatDate(request.submittedAt)}</span></div><section className="panel barangay-id-modal-information"><div className="barangay-id-modal-section-heading"><div><h3>Submitted details</h3><p>Read-only walk-in record</p></div></div><dl className="barangay-id-detail-list">{entries.map(([label, value]) => <div className="barangay-id-detail" key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{request.additionalDocuments?.length > 0 && <div className="walk-in-history-attachments"><h3>Submitted attachments</h3>{request.additionalDocuments.map(file => <p key={file.documentId}><FileText size={15}/>{file.documentType} · {file.fileName}</p>)}</div>}</section></div></dialog>;
}

const reportRanges = [['today','Today',1],['week','Last 7 days',7],['month','Last 30 days',30],['custom','Custom range']];
const reportDates = days => { const now=Date.now(); return [manilaReportDay(new Date(now-(days-1)*86400000)),manilaReportDay(new Date(now))]; };
export function WalkInReportModal({ onClose }) {
  const dialog=useRef(null);const [range,setRange]=useState('month');const [[from,to],setDates]=useState(()=>reportDates(30));const [format,setFormat]=useState('xlsx');const [busy,setBusy]=useState(false);const [error,setError]=useState('');const [notice,setNotice]=useState('');
  useEffect(()=>{if(!dialog.current.open)dialog.current.showModal();},[]);
  function close(){dialog.current?.close();onClose();}
  function setRangeValue(value){setRange(value);const days=reportRanges.find(([id])=>id===value)?.[2];if(days)setDates(reportDates(days));setError('');setNotice('');}
  async function submit(event){event.preventDefault();if(!from||!to||from>to){setError('Choose a valid start and end date.');return;}setBusy(true);setError('');setNotice('');try{const query=new URLSearchParams({from,to});const {data}=await api.get('/admin/walk-in/records?'+query);if(format==='pdf')setNotice('Choose Save as PDF in the print dialog.');await exportReportFile({...data,reportType:'walk-in-records',period:'records'},format);if(format!=='pdf')setNotice('Walk-in record downloaded.');}catch(failure){setNotice('');setError(failure.response?apiError(failure):'Could not generate the walk-in record.');}finally{setBusy(false);}}
  return <dialog ref={dialog} className="request-report-dialog walk-in-report-dialog" aria-labelledby="walk-in-report-title" onCancel={event=>{event.preventDefault();if(!busy)close();}}><header className="request-report-header"><span className="request-report-icon"><CalendarRange size={22}/></span><div><h2 id="walk-in-report-title">Generate Walk-in Record</h2><p>Export walk-in requests and processor information for the selected dates.</p></div><button type="button" className="request-report-close" aria-label="Close record export" disabled={busy} onClick={close}><X size={21}/></button></header><form className="request-report-form" onSubmit={submit}><fieldset disabled={busy}><div className="field"><label htmlFor="walk-in-report-range">Date range</label><select id="walk-in-report-range" value={range} onChange={event=>setRangeValue(event.target.value)}>{reportRanges.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></div><div className="request-report-dates"><div className="field"><label htmlFor="walk-in-report-from">From</label><input id="walk-in-report-from" required type="date" value={from} max={to||undefined} onChange={event=>{setDates([event.target.value,to]);setRange('custom');}}/></div><div className="field"><label htmlFor="walk-in-report-to">Through</label><input id="walk-in-report-to" required type="date" value={to} min={from||undefined} onChange={event=>{setDates([from,event.target.value]);setRange('custom');}}/></div></div><fieldset className="request-report-formats"><legend>Export format</legend><div className="request-report-format-options">{[['xlsx','Excel','.xlsx',FileSpreadsheet],['docx','Word / Docs','.docx',FileText],['pdf','PDF','Save as PDF',Printer]].map(([id,label,extension,Icon])=><label className="request-report-format" key={id}><input type="radio" name="walk-in-report-format" checked={format===id} onChange={()=>setFormat(id)}/><Icon size={19}/><span><strong>{label}</strong><small>{extension}</small></span></label>)}</div></fieldset></fieldset>{error&&<p className="error" role="alert">{error}</p>}{notice&&<p className="request-report-feedback" role="status">{notice}</p>}<footer className="request-report-actions"><button type="button" className="button secondary" disabled={busy} onClick={close}>Cancel</button><button className="button primary" disabled={busy} type="submit">{busy?<LoaderCircle className="spin" size={16}/>:<Download size={16}/>} {busy?'Preparing…':'Export record'}</button></footer></form></dialog>;
}

const barangayIdLabels = { fullName: 'Full name', address: 'Complete address', birthdate: 'Birthdate', birthplace: 'Birthplace', contactNumber: 'Contact number', emergencyName: 'Emergency contact name', emergencyPhone: 'Emergency contact number', previousId: 'Previous Barangay ID number', renewalReason: 'Reason for renewal' };
function BarangayIdDetails({ request, onClose }) {
  const [copied, setCopied] = useState('');
  const dialog = useRef(null);
  useEffect(() => { dialog.current?.showModal(); }, []);
  const values = request.values || {};
  const details = Object.entries(values).filter(([, value]) => value !== null && value !== undefined && value !== '').map(([key, value]) => [barangayIdLabels[key] || key.replace(/([A-Z])/g, ' $1').replace(/^./, letter => letter.toUpperCase()), Array.isArray(value) ? value.join(', ') : String(value)]);
  async function copy(label, value) {
    try { await navigator.clipboard.writeText(value); setCopied(label); window.setTimeout(() => setCopied(''), 1800); }
    catch { setCopied(''); }
  }
  const photo = request.additionalDocuments?.find(file => file.documentType === '1x1 ID Photo');
  return <dialog ref={dialog} className="barangay-id-details-dialog" aria-labelledby="barangay-id-details-title" onCancel={onClose} onClose={onClose}><div className="barangay-id-details-dialog-inner">
    <header className="barangay-id-modal-header"><div><span className="barangay-id-modal-eyebrow">WALK-IN REQUEST · BARANGAY ID</span><h2 id="barangay-id-details-title">{request.documentName}</h2><p>Review the submitted information and ID photo.</p></div><button className="barangay-id-modal-close" aria-label="Close details" onClick={() => dialog.current?.close()}><X size={20}/></button></header>
    <div className="barangay-id-modal-summary"><div className="barangay-id-summary-item"><span>Resident</span><strong>{request.requesterFullName}</strong></div><div className="barangay-id-summary-item"><span>Reference</span><strong>{request.referenceNumber}</strong></div></div>
    <div className="barangay-id-template-note"><span className="barangay-id-note-icon"><FileText size={18}/></span><p><strong>No official Barangay ID template is configured.</strong><span>Submitted details are shown for staff reference. Copy each field using its button.</span></p></div>
    <div className="barangay-id-modal-content"><aside className="barangay-id-modal-photo-column"><h3>Submitted photo</h3>{photo ? <BarangayIdPhoto requestId={request.id} photo={photo} requesterName={request.requesterFullName}/> : <div className="barangay-id-photo-empty">No 1x1 photo was attached to this request.</div>}</aside>
      <section className="barangay-id-modal-information"><div className="barangay-id-modal-section-heading"><div><h3>Submitted details</h3><p>{details.length} information fields</p></div></div>{details.length ? <dl className="barangay-id-detail-list">{details.map(([label, value]) => <div className="barangay-id-detail" key={label}><dt>{label}</dt><dd>{value}</dd><button className="barangay-id-copy-button" type="button" aria-label={`Copy ${label}`} onClick={() => copy(label, value)}>{copied === label ? <Check size={17}/> : <Copy size={16}/>}<span>{copied === label ? 'Copied' : 'Copy'}</span></button></div>)}</dl> : <p className="admin-empty">No submitted details were found.</p>}</section>
    </div>
  </div></dialog>;
}

function BarangayIdPhoto({ requestId, photo, requesterName }) {
  const [url, setUrl] = useState('');
  const [failure, setFailure] = useState('');
  useEffect(() => {
    let active = true;
    let objectUrl = '';
    adminService.attachment(requestId, photo.documentId).then(blob => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    }).catch(error => { if (active) setFailure(apiError(error, 'Could not load the submitted photo.')); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [requestId, photo.documentId]);
  return <div className="barangay-id-photo" aria-label="Submitted 1x1 ID photo">{failure ? <WalkInAlert title="Could not load photo">{failure}</WalkInAlert> : url ? <><img src={url} alt={`Submitted 1x1 ID photo for ${requesterName}`}/><p className="barangay-id-photo-filename">{photo.fileName}</p><a className="button secondary" href={url} download={photo.fileName}><Download size={16}/>Download photo</a></> : <p role="status">Loading submitted photo...</p>}</div>;
}
