export const requestStatuses=['Pending','Incomplete','Approved','Rejected','Expired','Ready for Release','Released'];
export const formatDate=value=>value?new Date(value).toLocaleString('en-PH',{timeZone:'Asia/Manila',dateStyle:'medium',timeStyle:'short'}):'—';
export function StatusBadge({status}){const color={'Pending':'pending','Incomplete':'processing','Approved':'ready','Expired':'rejected','Rejected':'rejected','Ready for Pickup':'ready','Ready for Release':'ready','Ready to Print':'ready','Released':'completed'}[status]||'pending';return <span className={`badge ${color}`}><i/>{['Ready for Pickup','Ready to Print'].includes(status)?'Ready for Release':status}</span>;}
const valueText=value=>Array.isArray(value)?value.join(', '):value===null||value===undefined||value===''?'Not provided':String(value);
export function RequestValues({request}){return <>{request.formSnapshot?.fields?.map(section=><section className="request-value-section" key={section.title}><h3>{section.title}</h3><dl className="review-grid">{section.fields.map(field=><div key={field.id}><dt>{field.label}</dt><dd>{valueText(request.values?.[field.id])}</dd></div>)}</dl></section>)}{request.values?.beneficiaryIsSelf==='no'&&<p>Relationship to requester: {request.values.relationship}</p>}<p className="muted">Priority assistance: {request.values?.priority?.join(', ')||'None'}. Self-declared; subject to staff verification.</p></>;}
export function RequestHistory({history=[],timeline=false}){
 if(!history?.length)return <p className="muted">No saved status events were returned. Refresh the history to check for updates.</p>;
 const newestFirst=[...history].sort((a,b)=>(Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0));
 return <ol className={`saved-history${timeline?' request-status-timeline':''}`}>{newestFirst.map((event,index)=><li key={event.eventId??index}>
  <StatusBadge status={event.toStatus}/>
  <span className="history-event-meta">{event.fromStatus&&event.fromStatus!==event.toStatus&&<><strong>{event.fromStatus} {'\u2192'} {event.toStatus}</strong><br/></>}<time dateTime={event.createdAt}>{formatDate(event.createdAt)}</time>{event.actor&&<> {'\u00b7'} {event.actor}</>}</span>
  {event.remarks&&<p className="history-event-remarks">{event.remarks}</p>}
 </li>)}</ol>;
}
