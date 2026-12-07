const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[char]));
export const manilaToday = () => new Intl.DateTimeFormat('en-CA', { timeZone:'Asia/Manila', year:'numeric', month:'2-digit', day:'2-digit' }).format(new Date());
export function printAge(birthdate, issuedOn) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthdate || '') || !/^\d{4}-\d{2}-\d{2}$/.test(issuedOn || '')) return '';
  const birth = new Date(`${birthdate}T00:00:00Z`), issued = new Date(`${issuedOn}T00:00:00Z`);
  if (!Number.isFinite(+birth) || !Number.isFinite(+issued) || birth.toISOString().slice(0,10)!==birthdate || issued.toISOString().slice(0,10)!==issuedOn || birth>issued) return '';
  let age = issued.getUTCFullYear()-birth.getUTCFullYear();
  if (issued.getUTCMonth()<birth.getUTCMonth() || (issued.getUTCMonth()===birth.getUTCMonth() && issued.getUTCDate()<birth.getUTCDate())) age--;
  return age;
}
const dateText = date => {
  if (!date || printAge(date,date)==='') return '';
  return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { timeZone:'UTC', month:'long', day:'numeric', year:'numeric' }).toUpperCase();
};
export function cohabitationDraft(request) {
  const values=request.values || {};
  return { fullName:values.fullName || '', birthdate:values.birthdate || '', partnerName:values.partnerName || '', partnerBirthdate:values.partnerBirthdate || '', address:values.address || '', remarks:'N/A', purpose:values.purpose || '', children:values.children || '', issueDate:manilaToday(), ctcNumber:'', ctcIssuedAt:'', ctcIssuedOn:'', orNumber:'', captainName:'', secretaryName:'' };
}
export function validateCohabitationPrint(data) {
  const errors={};
  for(const [key,label] of Object.entries({fullName:'First partner name',partnerName:'Second partner name',address:'Address',purpose:'Purpose',captainName:'Punong Barangay name',secretaryName:'Barangay Secretary name'})) if(!String(data[key] || '').trim()) errors[key]=`${label} is required.`;
  for(const key of ['birthdate','partnerBirthdate']) if(printAge(data[key],data.issueDate)==='') errors[key]='Enter a valid birthdate on or before the issue date.';
  if(!dateText(data.issueDate)) errors.issueDate='Enter a valid issue date.';
  const children=String(data.children || '').split('\n').filter(line=>line.trim());
  if(children.length>8) errors.children='A short-page certificate supports up to eight children. Ask staff to prepare an attachment for a longer list.';
  if(children.some(line=>{const parts=line.split('|');return parts.length!==2 || !parts[0].trim() || !/^\d{1,3}$/.test(parts[1].trim()) || Number(parts[1])>120;})) errors.children='Enter each child as Full Name | Age, one child per line.';
  return errors;
}
export function buildCohabitationPrintHtml(data, options={}) { return buildCertificatePrintHtml(data,{...options,documentType:'cohabitation'}); }
export function buildCertificatePrintHtml(data, { draft=true, documentType='cohabitation' }={}) {
  const residency=documentType==='residency';
  const clearance=documentType==='clearance'||residency;
  const title=residency?'Barangay Certification':clearance?'Barangay Clearance':'Certificate of Cohabitation';
  const text=(key,fallback='________________________')=>escape(String(data[key] || '').trim() || fallback);
  const person=(name,birth)=>`${text(name)}${printAge(data[birth],data.issueDate)!==''?`, ${printAge(data[birth],data.issueDate)} y/o`:''}${dateText(data[birth])?` born on ${escape(dateText(data[birth]))}`:''}`;
  const children=String(data.children || '').split('\n').filter(line=>line.trim()).slice(0,8);
  const day=Number(data.issueDate?.slice(-2));const ordinal=(day%100>=11&&day%100<=13)?'th':({1:'st',2:'nd',3:'rd'}[day%10] || 'th');
  const monthYear=dateText(data.issueDate)?new Date(`${data.issueDate}T00:00:00Z`).toLocaleDateString('en-US',{timeZone:'UTC',month:'long',year:'numeric'}).toUpperCase():'________________';
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'"><title>${title}</title><style>
${certificateStyles}
  </style></head><body><article class="certificate">${draft?'<div class="draft">DRAFT — FOR REVIEW</div>':''}<header class="certificate-header"><h1>TANGGAPAN NG PUNONG BARANGAY</h1><h2>${title.toUpperCase()}</h2></header><p class="salutation">To whom it may concern:</p><p class="introduction">This is to certify that the person whose name and thumb mark appears here on has requested a Barangay ${clearance?'Clearance':'Certification'} from this office and the information are listed below;</p>
  ${clearance ? `<div class="details"><strong>Name</strong><span>:</span><div class="value">${text('fullName')}</div><strong>Address</strong><span>:</span><div class="value">${text('address')}</div><strong>${residency?'Birthdate':'Birth Date'}</strong><span>:</span><div class="value">${escape(dateText(data.birthdate) || '________________________')}</div><strong>Birth Place</strong><span>:</span><div class="value">${text('birthplace')}</div><strong>Remarks</strong><span>:</span><div class="value">${text('remarks','N/A')}</div><strong>Purpose</strong><span>:</span><div class="value">${text('purpose')}</div></div>` : `<div class="details"><strong>Name</strong><span>:</span><div class="value partners"><div>${person('fullName','birthdate')}</div><div>${person('partnerName','partnerBirthdate')}</div></div><strong>Address</strong><span>:</span><div class="value">${text('address')}</div><strong>Remarks</strong><span>:</span><div class="value">${text('remarks','N/A')}</div><strong>Purpose</strong><span>:</span><div class="value">${text('purpose')}</div><strong>Name of Children</strong><span>:</span><div class="children">${children.length?children.map(line=>{const [name,age]=line.split('|');return `<div class="child"><span>${escape((name||'').trim())}</span><span>${escape((age||'').trim())} years old</span></div>`;}).join(''):'N/A'}</div></div>`}
  <p class="ordinance">This ${clearance?'clearance':'certification'} is being issued pursuant to Barangay Revenue Code ORDINANCE NO. 11 – 2019.</p><p class="issued">Issued this <strong>${day||'__'}<sup>${ordinal}</sup> day of ${escape(monthYear)}</strong>, at the office of the Punong Barangay, Barangay San Jose, Montalban, Rizal.</p>
  <div class="payment-thumb"><div class="payment">CTC No: ${text('ctcNumber','________________')}<br>Issued At: ${text('ctcIssuedAt','________________')}<br>Issued On: ${escape(dateText(data.ctcIssuedOn) || '________________')}<br>OR No.: ${text('orNumber','________________')}</div><div class="thumb">Thumb mark</div></div>
  <div class="applicant-signature">Signature over printed name of applicant</div><div class="captain"><strong>${text('captainName')}</strong><em>Punong Barangay</em></div>${clearance&&!residency?`<div class="captain clearance-secretary"><strong>${text('secretaryName')}</strong><em>Barangay Secretary</em></div>`:`<div class="secretary"><span>Issued by:</span><div><strong>${text('secretaryName')}</strong><em>Barangay Secretary</em></div></div>`}<p class="seal-note">${residency?`This clearance is valid for ${String(data.validityDays)==='45'?'Forty-five (45)':text('validityDays','____')} days from the date of issue and not valid without official seal.`:'Not valid without official seal.'}</p>${draft?'<p class="draft-note">For review only. Not an issued certificate.</p>':''}</article></body></html>`;
}

export { escape as escapePrint, dateText as formatPrintDate };
export const certificateStyles = `  @page{size:8.5in 11in;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:white;color:#111;font-family:Arial,Helvetica,sans-serif;font-size:11pt}.certificate{position:relative;width:8.5in;min-height:11in;padding:1.1in .65in .4in;line-height:1.5}.certificate-header{text-align:center;margin-bottom:22px}.certificate-header h1,.certificate-header h2{font-size:15pt;line-height:1.4;margin:0;font-weight:750}.certificate-header h2{margin-top:5px}.salutation{margin:0 0 18px}.introduction{text-indent:.45in;text-align:justify;margin:0 0 15px}.details{display:grid;grid-template-columns:1.5in 14px minmax(0,1fr);gap:6px 0;align-items:start}.details>strong{font-size:10.5pt}.value{font-weight:700;overflow-wrap:anywhere;white-space:pre-wrap}.partners>div+div{margin-top:4px}.children{font-weight:700;display:grid;gap:3px}.child{display:flex;gap:18px;justify-content:space-between}.child span:first-child{overflow-wrap:anywhere}.child span:last-child{white-space:nowrap}.ordinance{margin:20px 0 12px;text-indent:.45in;text-align:justify}.issued{margin:0;text-indent:.45in;text-align:justify}.payment-thumb{display:flex;align-items:flex-end;justify-content:space-between;gap:25px;margin-top:18px}.payment{font-size:9.5pt;line-height:1.8}.thumb{width:1.1in;height:1.05in;border:1px solid #111;text-align:center;padding-top:5px;flex-shrink:0}.applicant-signature{margin:26px auto 0;text-align:center;width:75%;border-top:1px solid #111;padding-top:5px;font-size:10pt}.captain{margin:32px 0 0 auto;width:60%;text-align:center}.clearance-secretary{margin:14px auto 0 0;width:50%}.captain strong,.secretary strong{display:block;font-weight:750;overflow-wrap:anywhere}.captain em,.secretary em{font-size:10.5pt}.secretary{display:flex;gap:14px;margin-top:28px;font-size:10.5pt}.seal-note{font-size:8pt;text-align:center;margin:16px 0 0}.draft{position:absolute;top:.45in;right:.65in;border:1px solid #777;padding:4px 10px;font-size:9pt;color:#666;letter-spacing:1px}.draft-note{text-align:center;color:#777;font-size:8pt;margin-top:12px}@media print{html,body{width:8.5in}.certificate{break-after:avoid}a{color:inherit;text-decoration:none}}
  `;
