import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApiResource } from '../hooks/useApiResource';
import { BookingBadge,SchedulePagination,ScheduleResource,claimDateText } from '../components/PickupSchedule';

export default function ResidentSchedule(){
  const [page,setPage]=useState(1);const schedules=useApiResource(`/pickups?page=${page}`);
  return <div className="resident-schedule-page"><div className="page-heading"><div><span className="eyebrow">YOUR DOCUMENT CLAIM DATES</span><h1>Claim schedule</h1><p>The barangay will assign the date when you can claim each document.</p></div><button className="button secondary" onClick={schedules.reload}>Refresh</button></div>
    <section className="panel schedule-my-bookings"><h2>My claim dates</h2><ScheduleResource resource={schedules}>{data=><><div className="schedule-booking-cards">{data.items.map(item=><article className="schedule-booking-card" key={item.requestId}><BookingBadge status={item.status}/><h3>{item.documentName}</h3><small>{item.referenceNumber}</small><p><strong>{item.status==='Cancelled'?'Awaiting a new claim date':claimDateText(item.claimDate)}</strong></p>{item.instructions&&<p>{item.instructions}</p>}{item.cancellationReason&&<p>{item.cancellationReason}</p>}<Link className="button secondary" to={`/requests/${item.requestId}`}>View request</Link></article>)}{!data.items.length&&<p className="schedule-note">No claim date has been assigned yet. Check <Link to="/requests">My requests</Link> for updates. Barangay staff will notify you when your schedule is set.</p>}</div><SchedulePagination data={data} onPage={setPage}/></>}</ScheduleResource></section>
  </div>;
}
