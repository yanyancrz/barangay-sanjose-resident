import { clearanceDraft, validateClearancePrint } from './clearancePrint.js';
import { buildCertificatePrintHtml } from './cohabitationPrint.js';

export function residencyDraft(request){
  return {...clearanceDraft(request),residencySince:request.values?.residencySince || '',validityDays:'45'};
}
export function validateResidencyPrint(data){
  const errors=validateClearancePrint({...data,purpose:'Residency verification'});
  if(!String(data.secretaryName || '').trim())errors.secretaryName='Barangay Secretary name is required.';
  const since=String(data.residencySince);
  if(!/^\d{4}$/.test(since)||Number(since)<1900||Number(since)>Number(data.issueDate?.slice(0,4))||Number(since)<Number(data.birthdate?.slice(0,4)))errors.residencySince='Enter the actual residency starting year, from the birth year through the issue year.';
  if(!/^\d{1,3}$/.test(String(data.validityDays))||Number(data.validityDays)<1||Number(data.validityDays)>365)errors.validityDays='Enter a validity period from 1 to 365 days.';
  return errors;
}
export function buildResidencyPrintHtml(data,options={}){
  return buildCertificatePrintHtml({...data,purpose:`RESIDENCY VERIFICATION (SINCE ${String(data.residencySince || '____')} UP TO PRESENT)`},{...options,documentType:'residency'});
}
