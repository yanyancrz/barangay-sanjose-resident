import { Link } from 'react-router-dom';
import { formatDate } from './RequestSummary';
export default function ClaimPeriod({request,resident=false}){
 if(request.status==='Expired')return <section className="notice" role="alert"><h2>Claim period expired</h2><p>This document was not claimed before {formatDate(request.claimExpiresAt)}. This request can no longer be claimed. A new request is required.</p>{resident&&<Link className="button primary" to={`/documents/${request.documentId}`}>Request this document again</Link>}</section>;
 if(!request.claimExpiresAt||request.status==='Released')return null;
 return <section className="notice"><h2>Claim deadline</h2>{request.paymentRequired!=null&&<p><strong>{request.paymentRequired?`Bring payment: ${Number(request.expectedFee).toLocaleString('en-PH',{style:'currency',currency:'PHP'})}`:'No payment required for this document.'}</strong>{!!request.paymentRequired&&' Payment is collected at the barangay office when you claim.'}</p>}<p><strong>{formatDate(request.claimExpiresAt)}</strong> (Philippine time)</p><p>Claim within {request.claimWindowDays} days from pickup confirmation on {formatDate(request.readyConfirmedAt)}. After the deadline, the request expires and a new request must be submitted.</p></section>;
}
