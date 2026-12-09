import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clearanceDraft, validateClearancePrint, buildClearancePrintHtml } from '../src/utils/clearancePrint.js';

const values={fullName:'Fictional Resident',address:'123 Sample Street, Barangay San Jose',birthdate:'2000-05-15',birthplace:'Fictional Birthplace',purpose:'Postal requirement'};
test('clearance maps saved request data without copying internal remarks or official signatures',()=>{
  const data=clearanceDraft({values,staffRemarks:'Private internal note'});
  assert.equal(data.birthplace,values.birthplace);assert.equal(data.fullName,values.fullName);assert.equal(data.remarks,'N/A');assert.equal(data.captainName,'');assert.equal(data.orNumber,'');
});
test('clearance validates its own fields without requiring a partner or children',()=>{
  const data={...clearanceDraft({values}),issueDate:'2026-11-18',captainName:'Fictional Captain'};
  assert.deepEqual(validateClearancePrint(data),{});
  assert.ok(validateClearancePrint({...data,birthplace:''}).birthplace);
  assert.ok(validateClearancePrint({...data,birthdate:'2026-02-30'}).birthdate);
});
test('clearance output follows the supplied layout and escapes resident data',()=>{
  const html=buildClearancePrintHtml({...clearanceDraft({values}),fullName:'<script>unsafe</script>',issueDate:'2026-11-18'});
  assert.ok(html.includes('BARANGAY CLEARANCE'));assert.ok(html.includes('Birth Place'));assert.ok(html.includes('MAY 15, 2000'));
  assert.ok(!html.includes('Name of Children'));assert.ok(!html.includes('Certificate of Cohabitation'));
  assert.match(html, /<em>Punong Barangay<\/em><\/div><div class="secretary clearance-secretary"><span>Noted by:<\/span><div><strong>_+<\/strong><em>Barangay Secretary<\/em>/);
  assert.match(html, /\.secretary\.clearance-secretary\{margin-top:14px\}/);
  assert.ok(buildClearancePrintHtml({...clearanceDraft({values}),secretaryName:'Secretary & Staff'}).includes('Secretary &amp; Staff'));
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));assert.ok(html.includes('size:8.5in 11in'));
});
