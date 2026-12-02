import { certificateStyles, cohabitationDraft, escapePrint, formatPrintDate, printAge } from './cohabitationPrint.js';

export function cohabitationParagraphDraft(request){
  const data=cohabitationDraft(request);
  return {...data,firstAge:String(printAge(data.birthdate,data.issueDate)),partnerAge:String(printAge(data.partnerBirthdate,data.issueDate)),cohabitationSince:request.values?.cohabitationSince || '',validityDays:'45'};
}
export function validateCohabitationParagraphPrint(data){
  const errors={};
  for(const[key,label]of Object.entries({fullName:'First partner name',partnerName:'Second partner name',address:'Address',captainName:'Punong Barangay name',secretaryName:'Barangay Secretary name'}))if(!String(data[key] || '').trim())errors[key]=`${label} is required.`;
  for(const key of ['firstAge','partnerAge'])if(!/^\d{1,3}$/.test(String(data[key]))||Number(data[key])>120)errors[key]='Enter a valid age from 0 to 120, as of the issue date.';
  if(printAge(data.issueDate,data.issueDate)==='')errors.issueDate='Enter a valid issue date.';
  if(!/^\d{4}$/.test(String(data.cohabitationSince))||Number(data.cohabitationSince)<1900||Number(data.cohabitationSince)>Number(data.issueDate?.slice(0,4)))errors.cohabitationSince='Enter the year they began living together, on or before the issue year.';
  if(!/^\d{1,3}$/.test(String(data.validityDays))||Number(data.validityDays)<1||Number(data.validityDays)>365)errors.validityDays='Enter a validity period from 1 to 365 days.';
  return errors;
}
export function buildCohabitationParagraphPrintHtml(data,{draft=true}={}){
  const text=(key,fallback='________________________')=>escapePrint(String(data[key] ?? '').trim() || fallback);
  const validDate=formatPrintDate(data.issueDate);const day=validDate?Number(data.issueDate.slice(-2)):0;
  const ordinal=day%100>=11&&day%100<=13?'th':({1:'st',2:'nd',3:'rd'}[day%10] || 'th');
  const monthYear=validDate?new Date(`${data.issueDate}T00:00:00Z`).toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'}).toUpperCase():'________________';
  const validity=String(data.validityDays)==='45'?'Forty-five (45)':text('validityDays','____');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>Certificate of Cohabitation</title><style>${certificateStyles}
  .cohabitation-paragraph{padding-top:1.25in}.cohabitation-paragraph .certificate-header{margin-bottom:35px}.cohabitation-paragraph .salutation{margin-bottom:27px}.cohabitation-paragraph .body-paragraph{text-indent:.45in;text-align:justify;margin:0 0 26px;overflow-wrap:anywhere}.cohabitation-paragraph .payment{margin-top:23px}.cohabitation-paragraph .captain{margin-top:60px}.cohabitation-paragraph .secretary{margin-top:65px}.cohabitation-paragraph .seal-note{margin-top:55px;font-style:italic;line-height:1.5}
  </style></head><body><article class="certificate cohabitation-paragraph">${draft?'<div class="draft">DRAFT — FOR REVIEW</div>':''}<header class="certificate-header"><h2>CERTIFICATE OF COHABITATION</h2></header><p class="salutation">To whom it may concern</p>
  <p class="body-paragraph">This is to certify that <strong>${text('fullName')}, ${text('firstAge')} y/o</strong> and <strong>${text('partnerName')}, ${text('partnerAge')} y/o</strong> are both residents of <strong>${text('address')}</strong>.</p>
  <p class="body-paragraph">This further certifies that they are both living together <strong>since ${text('cohabitationSince')} up to present</strong> on the above stated address.</p>
  <p class="body-paragraph">This certification is being issued upon the request of both parties for whatever legal purpose it may serve them.</p>
  <p class="issued">Issued this <strong>${day||'__'}<sup>${ordinal}</sup> day of ${escapePrint(monthYear)}</strong> at the office of the Punong Barangay, Barangay San Jose, Montalban, Rizal.</p>
  <div class="payment">CTC No.: ${text('ctcNumber','________________')}<br>Issued At: ${text('ctcIssuedAt','________________')}<br>Issued On: ${escapePrint(formatPrintDate(data.ctcIssuedOn) || '________________')}<br>OR No.: ${text('orNumber','________________')}</div>
  <div class="captain"><strong>${text('captainName')}</strong><em>Punong Barangay</em></div><div class="secretary"><span>Noted by:</span><div><strong>${text('secretaryName')}</strong><em>Barangay Secretary</em></div></div>
  <p class="seal-note">This clearance is valid for ${validity} days from the date of issue and not valid without official seal.</p>${draft?'<p class="draft-note">For review only. Not an issued certificate.</p>':''}</article></body></html>`;
}
