import { buildCertificatePrintHtml, cohabitationDraft, printAge } from './cohabitationPrint.js';

export function clearanceDraft(request) {
  return { ...cohabitationDraft(request), birthplace:request.values?.birthplace || '' };
}
export function validateClearancePrint(data) {
  const errors={};
  for(const [key,label] of Object.entries({fullName:'Full name',address:'Address',birthplace:'Birthplace',purpose:'Purpose',captainName:'Punong Barangay name'})) if(!String(data[key] || '').trim()) errors[key]=`${label} is required.`;
  if(printAge(data.birthdate,data.issueDate)==='') errors.birthdate='Enter a valid birthdate on or before the issue date.';
  if(printAge(data.issueDate,data.issueDate)==='') errors.issueDate='Enter a valid issue date.';
  return errors;
}
export const buildClearancePrintHtml = (data,options={}) => buildCertificatePrintHtml(data,{...options,documentType:'clearance'});
