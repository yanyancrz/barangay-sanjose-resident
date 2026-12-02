import { certificateStyles, escapePrint, formatPrintDate, manilaToday, printAge } from './cohabitationPrint.js';

export function indigencyDraft(request){
  const values=request.values || {};
  return { fullName:values.beneficiaryName || values.fullName || '', address:values.address || '', purpose:values.purpose || '', recipientName:values.office || '', recipientPosition:'', recipientOffice:'', issueDate:manilaToday(), captainName:'', secretaryName:'', validityDays:'45' };
}
export function validateIndigencyPrint(data){
  const errors={};
  for(const[key,label]of Object.entries({fullName:'Certified resident name',address:'Address',purpose:'Purpose',recipientName:'Addressee',captainName:'Punong Barangay name',secretaryName:'Barangay Secretary name'}))if(!String(data[key] || '').trim())errors[key]=`${label} is required.`;
  if(printAge(data.issueDate,data.issueDate)==='')errors.issueDate='Enter a valid issue date.';
  if(!/^\d{1,3}$/.test(String(data.validityDays))||Number(data.validityDays)<1||Number(data.validityDays)>365)errors.validityDays='Enter a validity period from 1 to 365 days.';
  return errors;
}
export function buildIndigencyPrintHtml(data,{draft=true}={}){
  const text=(key,fallback='________________________')=>escapePrint(String(data[key] || '').trim() || fallback);
  const validDate=formatPrintDate(data.issueDate);const day=validDate?Number(data.issueDate.slice(-2)):0;
  const ordinal=day%100>=11&&day%100<=13?'th':({1:'st',2:'nd',3:'rd'}[day%10] || 'th');
  const monthYear=validDate?new Date(`${data.issueDate}T00:00:00Z`).toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'}).toUpperCase():'________________';
  const validity=String(data.validityDays)==='45'?'Forty-five (45)':text('validityDays','____');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Certificate of Indigency</title><style>${certificateStyles}
  .certificate.indigency{padding-top:.8in;font-family:Calibri,Arial,Helvetica,sans-serif;font-size:12pt;line-height:1.7}.indigency .certificate-header{margin-bottom:42px}.indigency .recipient{display:grid;grid-template-columns:45px 12px minmax(0,1fr);font-weight:700;line-height:1.7;margin-bottom:28px}.recipient-lines{overflow-wrap:anywhere;white-space:pre-wrap}.indigency .indigency-paragraph{text-indent:.45in;text-align:justify;margin:0 0 22px;overflow-wrap:anywhere}.indigency .issued{line-height:1.7}.indigency .captain{margin-top:65px}.indigency .secretary{margin-top:52px}.indigency .seal-note{margin-top:55px;font-size:8.5pt;font-style:italic;line-height:1.5}
  </style></head><body><article class="certificate indigency">${draft?'<div class="draft">DRAFT — FOR REVIEW</div>':''}<header class="certificate-header"><h1>TANGGAPAN NG PUNONG BARANGAY</h1><h2>CERTIFICATE OF INDIGENCY</h2></header>
  <div class="recipient"><span>TO</span><span>:</span><div class="recipient-lines"><div>${text('recipientName')}</div>${String(data.recipientPosition || '').trim()?`<div>${text('recipientPosition')}</div>`:''}${String(data.recipientOffice || '').trim()?`<div>${text('recipientOffice')}</div>`:''}</div></div>
  <p class="indigency-paragraph">This is to certify that <strong>${text('fullName')}</strong>, resident of <strong>${text('address')}</strong> belongs to one of the indigent families of this Barangay. The income of this family is barely enough to meet their day-to-day needs.</p>
  <p class="indigency-paragraph">This certification is being issued upon the request of the above subject person in connection with his/her application for <strong>${text('purpose')}</strong>.</p>
  <p class="issued">Issued this <strong>${day||'__'}<sup>${ordinal}</sup> day of ${escapePrint(monthYear)}</strong>, at the office of the Punong Barangay, Barangay San Jose, Montalban, Rizal.</p>
  <div class="captain"><strong>${text('captainName')}</strong><em>Punong Barangay</em></div><div class="secretary"><span>Noted by:</span><div><strong>${text('secretaryName')}</strong><em>Barangay Secretary</em></div></div>
  <p class="seal-note">This clearance is valid for ${validity} days from the date of issue and not valid without official seal.</p>${draft?'<p class="draft-note">For review only. Not an issued certificate.</p>':''}</article></body></html>`;
}
