import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import DynamicForm from '../components/DynamicForm';
import DocumentPrint from '../components/DocumentPrint';
import { useApiResource } from '../hooks/useApiResource';
import { api } from '../services/api';
import WalkInAlert from '../components/WalkInAlert';

export default function WalkInRequest() {
  const navigate = useNavigate();
  const catalog = useApiResource('/document-types');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [ready, setReady] = useState(false);
  const document = catalog.data?.find(type => type.id === documentId);

  async function submit(values, uploads) {
    const form = new FormData();
    form.append('payload', JSON.stringify({ documentId, requesterName: name, requesterEmail: email, values }));
    for (const { file, documentType } of uploads) {
      form.append('files', file);
      form.append('documentTypes', documentType);
    }
    const { data } = await api.post('/admin/requests/walk-in', form, { timeout: 60000 });
    window.dispatchEvent(new Event('admin-request-updated'));
    navigate('/admin/walk-in/' + data.id + '/template', { replace: true });
  }

  return <div className="admin-request-page">
    <Link to="/admin/requests" className="back-link"><ArrowLeft size={16}/>All requests</Link>
    <div className="admin-heading"><div><h1>Walk-in document request</h1><p>Record an in-person request and open its template right away for printing.</p></div></div>
    {catalog.loading && <p role="status">Loading document types…</p>}
    {catalog.error && <WalkInAlert title="Could not load document types" action={<button type="button" className="button secondary" onClick={catalog.reload}>Try again</button>}>{catalog.error}</WalkInAlert>}
    {catalog.data && !ready && <form className="panel admin-section" onSubmit={event => {
      event.preventDefault();
      if (document && name.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) setReady(true);
    }}>
      <h2>Document and requester</h2>
      <div className="form-grid">
        <div className="field full"><label htmlFor="walk-in-document">Document type</label><select id="walk-in-document" required value={documentId} onChange={event => setDocumentId(event.target.value)}>
          <option value="">Select a document</option>
          {catalog.data.map(type => <option key={type.id} value={type.id}>{type.name}</option>)}
        </select></div>
        <div className="field"><label htmlFor="walk-in-name">Resident full name</label><input id="walk-in-name" maxLength={160} value={name} onChange={event => setName(event.target.value)} required/></div>
        <div className="field"><label htmlFor="walk-in-email">Resident email address</label><input id="walk-in-email" type="email" autoComplete="email" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} aria-describedby="walk-in-email-hint" required/><small id="walk-in-email-hint">A receipt with the request reference will be sent to this address.</small></div>
      </div>
      <button className="button primary" type="submit">Continue</button>
    </form>}
    {ready && document && <>
      <section className="panel admin-section">
        <h2>{document.name}</h2>
        <p>{name.trim()} · {email.trim()}</p>
        <button type="button" className="button secondary" onClick={() => setReady(false)}>Change requester or document</button>
      </section>
      <DynamicForm key={document.id} document={document} requester={{ fullName: name.trim() }} onSubmit={submit} submitLabel="Save and print template"/>
    </>}
  </div>;
}

export function WalkInTemplate() {
  const { requestId } = useParams();
  const request = useApiResource('/admin/requests/' + encodeURIComponent(requestId), 30000);
  return <div className="admin-request-page">
    <Link to="/admin/walk-in" className="back-link"><ArrowLeft size={16}/>New walk-in request</Link>
    {request.loading && <p role="status">Loading document template…</p>}
    {request.error && <WalkInAlert title="Could not load document template" action={<button type="button" className="button secondary" onClick={request.reload}>Try again</button>}>{request.error}</WalkInAlert>}
    {request.data?.isWalkIn && <>
      <div className="admin-heading">
        <div><h1>{request.data.documentName}</h1><p>{request.data.referenceNumber} · {request.data.requesterFullName} · {request.data.requesterEmail}</p></div>
        <span className="walk-in-print-note">Template ready to print; no separate approval is needed.</span>
      </div>
      <DocumentPrint request={request.data} initiallyOpen/>
    </>}
    {request.data && !request.data.isWalkIn && <p>This request was submitted through the resident portal.</p>}
  </div>;
}
