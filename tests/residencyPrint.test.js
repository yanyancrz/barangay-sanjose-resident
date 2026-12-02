import { test } from 'node:test';
import assert from 'node:assert/strict';
import { residencyDraft, validateResidencyPrint, buildResidencyPrintHtml } from '../src/utils/residencyPrint.js';

const values={fullName:'Fictional Resident',address:'123 Sample Street, Barangay San Jose',birthdate:'2000-05-15',birthplace:'Fictional Birthplace',purpose:'Original request purpose',yearsOfResidency:'16'};
const ready={...residencyDraft({values}),issueDate:'2026-11-18',residencySince:'2010',captainName:'Fictional Captain',secretaryName:'Fictional Secretary'};
test('residency draft preserves request details without guessing its start year or receipt/signature information',()=>{
  const draft=residencyDraft({values});assert.equal(draft.fullName,values.fullName);assert.equal(draft.residencySince,'');assert.equal(draft.birthplace,values.birthplace);assert.equal(draft.captainName,'');assert.equal(draft.orNumber,'');
});
test('residency requires birthplace, actual starting year, signatories and validity',()=>{
  assert.deepEqual(validateResidencyPrint(ready),{});assert.ok(validateResidencyPrint({...ready,birthplace:''}).birthplace);
  assert.ok(validateResidencyPrint({...ready,residencySince:'1999'}).residencySince);assert.ok(validateResidencyPrint({...ready,residencySince:'2027'}).residencySince);assert.ok(validateResidencyPrint({...ready,secretaryName:''}).secretaryName);assert.ok(validateResidencyPrint({...ready,validityDays:'0'}).validityDays);
});
test('residency prints the supplied certification heading and verification purpose without good-moral claims',()=>{
  const html=buildResidencyPrintHtml({...ready,fullName:'<script>bad</script>'});
  assert.ok(html.includes('BARANGAY CERTIFICATION'));assert.ok(html.includes('RESIDENCY VERIFICATION (SINCE 2010 UP TO PRESENT)'));assert.ok(html.includes('Birthdate'));assert.ok(html.includes('Birth Place'));assert.ok(html.includes('Issued by:'));assert.ok(html.includes('Forty-five (45)'));assert.ok(html.includes('Thumb mark'));
  assert.ok(!html.includes('GOOD MORAL CHARACTER'));assert.ok(!html.includes('Original request purpose'));assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));
});
