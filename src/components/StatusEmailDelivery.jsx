import { useState } from 'react';
import { useApiResource } from '../hooks/useApiResource';
import { api,apiError } from '../services/api';
import { formatDate } from './RequestSummary';
export default function StatusEmailDelivery({requestId,version}){
 const resource=useApiResource(`/admin/requests/${requestId}/email-notifications?version=${version}`,10000);const [error,setError]=useState(''),[busy,setBusy]=useState(false);
 const labels={Pending:'Queued',Sending:'Sending',Retry:'Retry scheduled',Sent:'Sent',Failed:'Delivery failed',Skipped:'Superseded update'};
 return <section className="panel admin-section"><h2>Email notifications</h2><p>Status updates are queued separately from the saved request history.</p>{resource.loading?<p role="status">Loading email delivery status…</p>:resource.error?<p className="error" role="alert">{resource.error}</p>:<ul className="saved-history">{resource.data?.items?.length?resource.data.items.map(item=><li key={item.id}><strong>{item.status||'Request update'} — {labels[item.state]||item.state}</strong><p>{formatDate(item.sentAt||item.createdAt)}</p>{item.state==='Retry'&&<p>Next attempt: {formatDate(item.nextAttemptAt)}</p>}{item.state==='Failed'&&<><p>The request status is saved. Check the email service, then retry sending.</p><button className="button secondary" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{await api.post(`/admin/requests/${requestId}/email-notifications/${item.id}/retry`);resource.reload();}catch(e){setError(apiError(e));}finally{setBusy(false);}}}>Retry email</button></>}</li>):<li>No email notifications queued for this request yet.</li>}</ul>}{error&&<p className="error" role="alert">{error}</p>}</section>;
}
