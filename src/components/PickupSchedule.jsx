import { CalendarDays } from 'lucide-react';
import { useApiResource } from '../hooks/useApiResource';
import '../scheduling.css';

export const scheduleDay=(value=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
export const claimDateText=value=>value?new Date(`${String(value).slice(0,10)}T00:00:00+08:00`).toLocaleDateString('en-PH',{timeZone:'Asia/Manila',weekday:'long',year:'numeric',month:'long',day:'numeric'}):'Not yet assigned';
export function BookingBadge({status}){return <span className={`booking-badge booking-${status?.toLowerCase()}`}>{status==='Assigned'?'Claim date set':status==='Cancelled'?'Schedule withdrawn':status==='Completed'?'Claimed':status}</span>;}
export function ScheduleResource({resource,children}){return resource.loading?<p className="schedule-loading" role="status">Loading schedules…</p>:resource.error?<div role="alert"><p className="error">{resource.error}</p><button className="button secondary" onClick={resource.reload}>Try again</button></div>:resource.data?children(resource.data):null;}
export function SchedulePagination({data,onPage}){return <div className="schedule-pagination"><span>{data.total} records · Page {data.page}</span><div><button className="button secondary" disabled={data.page<=1} onClick={()=>onPage(data.page-1)}>Previous</button><button className="button secondary" disabled={data.page*data.pageSize>=data.total} onClick={()=>onPage(data.page+1)}>Next</button></div></div>;}
export default function PickupSchedule({request}){
  const r=useApiResource(`/requests/${encodeURIComponent(request.id)}/pickup`);
  return <section className="panel pickup-booking-widget"><div className="schedule-section-heading"><CalendarDays size={23}/><div><h2>Document claim date</h2><p>Assigned by barangay staff.</p></div></div><ScheduleResource resource={r}>{({booking})=>booking?<div className="schedule-current"><div><BookingBadge status={booking.status}/><strong>{booking.status==='Cancelled'?'Awaiting a new claim date':claimDateText(booking.claimDate)}</strong>{booking.instructions&&<p>{booking.instructions}</p>}{booking.cancellationReason&&<p>{booking.cancellationReason}</p>}</div></div>:<p className="schedule-note">No claim date assigned yet. Barangay staff will notify you once it is set.</p>}</ScheduleResource></section>;
}
