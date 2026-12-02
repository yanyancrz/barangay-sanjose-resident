import { certificateStyles, cohabitationDraft, escapePrint, formatPrintDate, printAge } from './cohabitationPrint.js';

export function certificationDraft(request){
  return {...cohabitationDraft(request),validityDays:'45'};
}
export function validateCertificationPrint(data){
  const errors={};
  for(const[key,label]of Object.entries({fullName:'Resident name',address:'Address',purpose:'Purpose',captainName:'Punong Barangay name',secretaryName:'Barangay Secretary name'}))if(!String(data[key] || '').trim())errors[key]=`${label} is required.`;
  if(printAge(data.issueDate,data.issueDate)==='')errors.issueDate='Enter a valid issue date.';
  if(!/^\d{1,3}$/.test(String(data.validityDays))||Number(data.validityDays)<1||Number(data.validityDays)>365)errors.validityDays='Enter a validity period from 1 to 365 days.';
  return errors;
}
export function buildCertificationPrintHtml(data,{draft=true}={}){
  const text=(key,fallback='________________________')=>escapePrint(String(data[key] || '').trim() || fallback);
  const validDate=formatPrintDate(data.issueDate);const day=validDate?Number(data.issueDate.slice(-2)):0;
  const ordinal=day%100>=11&&day%100<=13?'th':({1:'st',2:'nd',3:'rd'}[day%10] || 'th');
  const monthYear=validDate?new Date(`${data.issueDate}T00:00:00Z`).toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'}).toUpperCase():'________________';
  const validity=String(data.validityDays)==='45'?'Forty-five (45)':text('validityDays','____');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Barangay Certification</title><style>${certificateStyles}
  .certification .certificate-header{margin-bottom:30px}.certification .certification-paragraph{text-indent:.45in;text-align:justify;margin:0 0 23px;overflow-wrap:anywhere}.certification .salutation{margin-bottom:25px}.certification .secretary{margin-top:36px}.certification .seal-note{margin-top:35px;font-style:italic;line-height:1.5}
  </style></head><body><article class="certificate certification">${draft?'<div class="draft">DRAFT — FOR REVIEW</div>':''}<header class="certificate-header"><h1>TANGGAPAN NG PUNONG BARANGAY</h1><h2>BARANGAY CERTIFICATION</h2></header><p class="salutation">To whom it may concern:</p>
  <p class="certification-paragraph">This is to certify that <strong>${text('fullName')}</strong>, resident of <strong>${text('address')}</strong> is personally known to be a person of <strong>GOOD MORAL CHARACTER, PEACEFUL and LAW-ABIDING CITIZEN of THE COMMUNITY.</strong></p>
  <p class="certification-paragraph">This further certifies that he/she is not a member, nor has joined subversive society organization against the government.</p>
  <p class="certification-paragraph">This certification is being issued upon the request of the above named person to be used for his/her application for <strong>${text('purpose')}</strong> purposes only.</p>
  <p class="issued">Issued this <strong>${day||'__'}<sup>${ordinal}</sup> day of ${escapePrint(monthYear)}</strong>, at the office of the Punong Barangay, Barangay San Jose, Montalban, Rizal.</p>
  <div class="payment-thumb"><div class="payment">CTC No.: ${text('ctcNumber','________________')}<br>Issued At: ${text('ctcIssuedAt','________________')}<br>Issued On: ${escapePrint(formatPrintDate(data.ctcIssuedOn) || '________________')}<br>OR No.: ${text('orNumber','________________')}</div><div class="thumb">Thumb mark</div></div>
  <div class="applicant-signature">Signature over printed name of applicant</div><div class="captain"><strong>${text('captainName')}</strong><em>Punong Barangay</em></div><div class="secretary"><span>Noted by:</span><div><strong>${text('secretaryName')}</strong><em>Barangay Secretary</em></div></div>
  <p class="seal-note">This clearance is valid for ${validity} days from the date of issue and not valid without official seal.</p>${draft?'<p class="draft-note">For review only. Not an issued certificate.</p>':''}</article></body></html>`;
}
