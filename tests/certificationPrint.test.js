import { test } from 'node:test';
import assert from 'node:assert/strict';
import { certificationDraft, validateCertificationPrint, buildCertificationPrintHtml } from '../src/utils/certificationPrint.js';
import { documentTypes } from '../src/data/documentTypes.js';

const values={fullName:'Fictional Resident',address:'123 Sample Street, Barangay San Jose',purpose:'BOARD EXAM',contactNumber:'09123456789'};
test('good moral certification has a distinct catalog entry with configurable resident request fields',()=>{
  const document=documentTypes.find(item=>item.id==='barangay-certification');
  assert.ok(document);assert.equal(document.beneficiaryMode,'self');
  assert.deepEqual(document.fields.flatMap(section=>section.fields.map(field=>field.id)),['fullName','address','contactNumber','purpose']);
});
test('certification requires names, purpose, valid issue date and validity, without birthdate/partner fields',()=>{
  const data={...certificationDraft({values}),issueDate:'2026-11-18',captainName:'Fictional Captain',secretaryName:'Fictional Secretary'};
  assert.deepEqual(validateCertificationPrint(data),{});assert.ok(validateCertificationPrint({...data,purpose:''}).purpose);assert.ok(validateCertificationPrint({...data,secretaryName:''}).secretaryName);assert.ok(validateCertificationPrint({...data,validityDays:'0'}).validityDays);
});
test('certification follows the supplied wording and leaves signatures, receipts and claims for staff review',()=>{
  const data=certificationDraft({values,staffRemarks:'Internal note'});const html=buildCertificationPrintHtml({...data,fullName:'<script>invalid</script>'});
  assert.equal(data.orNumber,'');assert.equal(data.captainName,'');assert.equal(data.secretaryName,'');
  assert.ok(html.includes('BARANGAY CERTIFICATION'));assert.ok(html.includes('GOOD MORAL CHARACTER'));assert.ok(html.includes('This further certifies'));assert.ok(html.includes('Noted by:'));assert.ok(html.includes('Thumb mark'));assert.ok(html.includes('Forty-five (45)'));assert.ok(html.includes('DRAFT'));
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));assert.ok(!html.includes('Internal note'));assert.ok(!html.includes('Birth Date'));
});
