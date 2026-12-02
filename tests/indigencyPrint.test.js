import { test } from 'node:test';
import assert from 'node:assert/strict';
import { indigencyDraft, validateIndigencyPrint, buildIndigencyPrintHtml } from '../src/utils/indigencyPrint.js';

const values={requesterName:'Fictional Processor',beneficiaryName:'Fictional Certified Resident',address:'123 Sample Street, Barangay San Jose',office:'Fictional Receiving Office',purpose:'MEDICAL ASSISTANCE for a family member'};
test('indigency uses the named beneficiary rather than the processing resident',()=>{
  const data=indigencyDraft({values,staffRemarks:'Private staff note'});
  assert.equal(data.fullName,values.beneficiaryName);assert.equal(data.recipientName,values.office);assert.equal(data.validityDays,'45');assert.equal(data.captainName,'');assert.equal(data.secretaryName,'');assert.ok(!JSON.stringify(data).includes('Private staff note'));
});
test('indigency validates recipient, signatories, date, and stated validity without unrelated fields',()=>{
  const data={...indigencyDraft({values}),issueDate:'2026-11-18',captainName:'Fictional Captain',secretaryName:'Fictional Secretary'};
  assert.deepEqual(validateIndigencyPrint(data),{});assert.ok(validateIndigencyPrint({...data,recipientName:''}).recipientName);
  assert.ok(validateIndigencyPrint({...data,validityDays:'0'}).validityDays);assert.ok(validateIndigencyPrint({...data,validityDays:'366'}).validityDays);assert.ok(validateIndigencyPrint({...data,issueDate:'2026-02-30'}).issueDate);
});
test('indigency follows the paragraph template, has a Noted by section, and escapes all inputs',()=>{
  const html=buildIndigencyPrintHtml({...indigencyDraft({values}),recipientName:'<img src=x onerror=alert(1)>',issueDate:'2026-11-18'});
  assert.ok(html.includes('CERTIFICATE OF INDIGENCY'));assert.ok(html.includes('Noted by:'));assert.ok(html.includes('Forty-five (45)'));assert.ok(html.includes('size:8.5in 11in'));
  assert.ok(html.includes('&lt;img'));assert.ok(!html.includes('<img'));assert.ok(!html.includes('CTC No:'));assert.ok(!html.includes('Thumb mark'));assert.ok(!html.includes('Fictional Processor'));
});
