import { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, LoaderCircle, Printer, X } from 'lucide-react';
import { buildCohabitationPrintHtml, cohabitationDraft, validateCohabitationPrint } from '../utils/cohabitationPrint';
import { clearanceDraft, validateClearancePrint, buildClearancePrintHtml } from '../utils/clearancePrint';
import { indigencyDraft, validateIndigencyPrint, buildIndigencyPrintHtml } from '../utils/indigencyPrint';
import { certificationDraft, validateCertificationPrint, buildCertificationPrintHtml } from '../utils/certificationPrint';
import { cohabitationParagraphDraft, validateCohabitationParagraphPrint, buildCohabitationParagraphPrintHtml } from '../utils/cohabitationParagraphPrint';
import { residencyDraft, validateResidencyPrint, buildResidencyPrintHtml } from '../utils/residencyPrint';
import { api, apiError } from '../services/api';
import '../certificate-print.css';
import ManualDocumentPrint from './ManualDocumentPrint';
import { useApiResource } from '../hooks/useApiResource';

const templates={residency:{name:'Certificate of Residency - Residency Verification',draft:residencyDraft,validate:validateResidencyPrint,html:buildResidencyPrintHtml},'barangay-certification':{name:'Barangay Certification',draft:certificationDraft,validate:validateCertificationPrint,html:buildCertificationPrintHtml},indigency:{name:'Certificate of Indigency',draft:indigencyDraft,validate:validateIndigencyPrint,html:buildIndigencyPrintHtml},cohabitation:{name:'Certificate of Cohabitation',draft:cohabitationDraft,validate:validateCohabitationPrint,html:buildCohabitationPrintHtml},clearance:{name:'Barangay Clearance',draft:clearanceDraft,validate:validateClearancePrint,html:buildClearancePrintHtml}};
export default function DocumentPrint({request,initiallyOpen=false}){
  const [open,setOpen]=useState(initiallyOpen);
  const fulfillment=useApiResource(`/admin/requests/${request.id}/fulfillment`);
  const template=templates[request.documentId];
  if(!template)return <>{fulfillment.loading&&<p role="status">Loading template instructions…</p>}{fulfillment.error&&<p className="error">{fulfillment.error}</p>}{fulfillment.data&&<><ManualDocumentPrint request={request} fulfillment={fulfillment}/></>}</>;
  return <><section className="panel admin-section certificate-print-entry"><h2>Document template</h2><p>{template.name} · Short bond paper (8.5 × 11 in).</p><button className="button secondary" onClick={()=>setOpen(true)}><FileText size={17}/>Prepare print preview</button><small>Complete the missing details and review the certificate before printing.</small>{fulfillment.data?.record?.printedAt&&<p className="notice">Print confirmed. Issue date: {fulfillment.data.record.issueDate}. Valid until: {fulfillment.data.record.validUntil}.</p>}</section>{fulfillment.error&&<p className="error">{fulfillment.error}</p>}{open&&<PrintEditor request={request} template={template} fulfillment={fulfillment} onClose={()=>setOpen(false)}/>}</>;
}
const paragraphTemplate={name:'Certificate of Cohabitation — Paragraph format',draft:cohabitationParagraphDraft,validate:validateCohabitationParagraphPrint,html:buildCohabitationParagraphPrintHtml};
const defaultSignatories = {
  captainName: 'HON. GLENN S. EVANGELISTA',
  secretaryName: 'SEC.MINERVA D. QUITA',
};
function PrintEditor({request,template:defaultTemplate,fulfillment,onClose}){
  const cohabitation=request.documentId==='cohabitation';
  const [layout,setLayout]=useState('detailed');
  const paragraph=cohabitation&&layout==='paragraph';
  const template=paragraph?paragraphTemplate:defaultTemplate;
  const indigency=request.documentId==='indigency';
  const certification=request.documentId==='barangay-certification';
  const residency=request.documentId==='residency';
  const dialog=useRef(null),frame=useRef(null);const [data,setData]=useState(()=>({
    ...(cohabitation?cohabitationParagraphDraft(request):defaultTemplate.draft(request)),
    ...defaultSignatories,
  }));const [confirmed,setConfirmed]=useState(false),[overflow,setOverflow]=useState(false),[ready,setReady]=useState(false);
  const [printing,setPrinting]=useState(false),[failure,setFailure]=useState('');
  const record=fulfillment.data?.record;
  useEffect(()=>{if(fulfillment.data)setData(old=>({...old,issueDate:fulfillment.data.proposedIssueDate,validityDays:'45',orNumber:''}));},[fulfillment.data]);
  const errors=template.validate(data);if(cohabitation&&!data.coupleType)errors.coupleType='Select the declared couple type.';const eligible=request.isWalkIn||['Ready for Release','Ready to Print','Ready for Pickup','Released'].includes(request.status);const draft=!eligible||!confirmed||Object.keys(errors).length>0;
  const html=useMemo(()=>template.html(data,{draft}),[data,draft,template]);
  const field=(id,label,type='text',helper)=> <div className="field" key={id}><label htmlFor={`print-${id}`}>{label}</label>{type==='textarea'?<textarea id={`print-${id}`} rows={id==='children'?4:2} value={data[id]} disabled={printing} maxLength={id==='children'?1000:500} onChange={e=>change(id,e.target.value)}/>:<input id={`print-${id}`} type={type} value={data[id]} disabled={printing||id==='issueDate'||id==='validityDays'} maxLength={160} onChange={e=>change(id,e.target.value)}/>}<small>{helper||errors[id]||''}</small></div>;
  function change(id,value){setData(previous=>({...previous,[id]:value}));setConfirmed(false);setReady(false);setFailure('');}
  async function print(){
    if(printing||draft||overflow||!ready)return;
    setPrinting(true);setFailure('');
    try{
      const {data:latest}=await api.get(`/admin/requests/${encodeURIComponent(request.id)}`);
      if(latest.version!==request.version||!latest.isWalkIn&&!['Ready for Release','Ready to Print','Ready for Pickup','Released'].includes(latest.status)){
        setFailure('This request changed or is no longer available for printing. Close the preview and refresh it.');return;
      }
      await api.post(`/admin/requests/${request.id}/print-authorizations`,{requestVersion:request.version,fulfillmentVersion:record?.version||0,templateId:cohabitation?`cohabitation-${layout}`:request.documentId,issueDate:data.issueDate,fields:data});fulfillment.reload();
      frame.current?.contentWindow?.focus();frame.current?.contentWindow?.print();
    }catch(error){setFailure(apiError(error));}finally{setPrinting(false);}
  }
  return <dialog ref={node=>{dialog.current=node;if(node&&!node.open)node.showModal();}} className="certificate-editor-dialog" aria-labelledby="certificate-editor-title" onCancel={onClose} onClose={onClose}>
    <header className="certificate-editor-header"><div><h2 id="certificate-editor-title">Prepare {template.name}</h2><p>{request.referenceNumber} · Short / Letter · 8.5 × 11 inches</p></div><button className="icon-button" aria-label="Close print preview" onClick={onClose}><X size={22}/></button></header>
    <div className="certificate-editor-layout"><form className="certificate-editor-fields" onSubmit={e=>e.preventDefault()}>
      {!eligible&&<div className="notice">Draft preview only. Confirm Ready for Release before printing.</div>}
      {cohabitation&&<><div className="field"><label htmlFor="couple-type">Declared couple type</label><select id="couple-type" value={data.coupleType||''} onChange={e=>{change('coupleType',e.target.value);setLayout(e.target.value==='same-sex'?'paragraph':'detailed');}}><option value="">Select couple type</option><option value="same-sex">Same-sex couple</option><option value="opposite-sex">Opposite-sex couple</option></select><small>Select from the submitted information; never infer from names.</small></div><div className="field"><label htmlFor="cohabitation-layout">Cohabitation layout</label><select id="cohabitation-layout" value={layout} disabled={printing} onChange={e=>{setLayout(e.target.value);setConfirmed(false);setReady(false);setFailure('');}}><option value="detailed">Detailed format - with children</option><option value="paragraph">Paragraph format - living together since</option></select></div></>}
      <p className="certificate-editor-help">Check the submitted details. Reviewed print fields are recorded with the authorized print job. Printing does not change the request status.</p>
      {indigency?<><h3>Addressee</h3>{field('recipientName','Addressed to / person or office')}{field('recipientPosition','Position / title (optional)')}{field('recipientOffice','Office / organization (optional)')}<h3>Certified resident</h3>{field('fullName','Name of person the certificate is for')}{field('address','Complete residential address','textarea')}</>:cohabitation?<><h3>Partners and residence</h3>{field('fullName','First partner — full name')}{!paragraph&&field('birthdate','First partner — birthdate','date')}{field('partnerName','Second partner — full name')}{!paragraph&&field('partnerBirthdate','Second partner — birthdate','date')}{paragraph&&<>{field('firstAge','First partner age (as of issue date)','number')}{field('partnerAge','Second partner age (as of issue date)','number')}</>}{field('address','Complete residential address','textarea')}</>:<><h3>Resident information</h3>{field('fullName','Full name')}{field('address','Complete residential address','textarea')}{!certification&&<>{field('birthdate','Birthdate','date')}{field('birthplace','Birthplace')}</>}</>}
      <h3>Certificate details</h3>{!paragraph&&!residency&&field('purpose','Purpose','textarea',cohabitation?'Use COHABITATION (SINCE [YEAR] UP TO PRESENT), with the actual verified year.':indigency?'Include the assistance type and, when applicable, the assisted person and relationship.':certification?'Enter the actual purpose, such as BOARD EXAM.':'Enter the actual purpose stated in the clearance request.')}{!indigency&&!certification&&!paragraph&&field('remarks','Certificate remarks','text','Public certificate remarks only. Internal request remarks are not copied.')}{cohabitation&&!paragraph&&<>{field('children','Children — names and ages','textarea','One per line: Full Name | Age. Leave blank if none.')}{errors.children&&<p className="error">{errors.children}</p>}</>}{paragraph&&<>{field('cohabitationSince','Living together since (year)','number','Enter the actual year confirmed by both partners.')}<p className="certificate-editor-help">This layout uses the general legal-purpose statement shown in the sample. The original request purpose remains unchanged.</p></>}{residency&&<>{field('residencySince','Resident since (year)','number','Enter the actual starting year confirmed by barangay records. The printed purpose will read RESIDENCY VERIFICATION (SINCE [YEAR] UP TO PRESENT).')}{request.values?.yearsOfResidency!==undefined&&<p className="certificate-editor-help">Submitted request: {request.values.yearsOfResidency} year(s) of residency. Confirm the exact starting year before printing.</p>}</>}{field('issueDate','Date of issue','date')}
      {!indigency&&<><h3>CTC information (optional)</h3>{field('ctcNumber','CTC number (if applicable)')}{field('ctcIssuedAt','CTC issued at (if applicable)')}{field('ctcIssuedOn','CTC issued on (if applicable)','date')}</>}
      {(indigency||certification||paragraph||residency)&&field('validityDays','Validity in days','number','The supplied template states 45 days. The issue date and 45-day validity are fixed by the server.')}
      <h3>Authorized signatories</h3>{field('captainName','Punong Barangay — printed name')}{field('secretaryName','Barangay Secretary — printed name')}
      <p className="certificate-editor-help">{paragraph?'Signatures and official seal must be completed by the appropriate persons. No signature or seal is added automatically.':'Signatures, thumb mark, and official seal must be completed by the appropriate persons. No signature or seal is added automatically.'}</p>
      <label className="check consent"><input type="checkbox" checked={confirmed} disabled={printing} onChange={e=>{setConfirmed(e.target.checked);setReady(false);}}/>{certification?'I reviewed the resident identity and barangay records supporting the good moral character and other statements in this certification, along with all printed details.':'I reviewed all applicant information, issue date, and signatory names shown in this printout.'}</label>
      {Object.keys(errors).length>0&&<p className="error" role="status">Complete the required details to enable final printing.</p>}
    </form><div className="certificate-preview-column"><div className="certificate-preview-toolbar"><span>{draft?'Draft preview':'Ready for printing'} · Short bond paper</span><button className="button primary" disabled={printing||draft||overflow||!ready} onClick={print}>{printing?<LoaderCircle className="spin" size={17}/>:<Printer size={17}/>} {printing?'Checking request…':'Print / Save as PDF'}</button></div><p className="certificate-print-count" role="status">Confirmed actual printouts: <strong>{record?.printCount||0}</strong></p>{failure&&<p className="error" role="alert">{failure}</p>}{record?.authorizationId&&<div className="notice"><p>After printing or saving this document, confirm it here to add to the actual print count.</p><button className="button primary" disabled={printing} onClick={async()=>{setPrinting(true);try{await api.post(`/admin/requests/${request.id}/confirm-printed`,{authorizationId:record.authorizationId,version:record.version});fulfillment.reload();}catch(e){setFailure(apiError(e));}finally{setPrinting(false);}}}>Confirm actual printout</button></div>}
      <p className="certificate-print-instructions">Select Letter / 8.5 × 11 in, 100% scale, and turn browser headers and footers off.</p>{overflow&&<p className="error" role="alert">Content exceeds one short page. Shorten the text or ask staff to prepare an attachment before printing.</p>}
      <div className="certificate-paper-scroll"><iframe ref={frame} title={`Short bond paper ${template.name} preview`} srcDoc={html} sandbox="allow-same-origin allow-modals" onLoad={()=>{const paper=frame.current?.contentDocument?.querySelector('.certificate');setOverflow(!!paper&&paper.getBoundingClientRect().height>1057);setReady(true);}}/></div>
    </div></div>
  </dialog>;
}
