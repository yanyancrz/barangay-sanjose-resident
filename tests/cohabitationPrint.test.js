import { test } from 'node:test';
import assert from 'node:assert/strict';
import { printAge, cohabitationDraft, validateCohabitationPrint, buildCohabitationPrintHtml } from '../src/utils/cohabitationPrint.js';

const example={fullName:'Fictional Partner One',birthdate:'2000-05-15',partnerName:'Fictional Partner Two',partnerBirthdate:'2001-06-20',address:'123 Sample Street, Barangay San Jose',purpose:'COHABITATION (SINCE 2020 UP TO PRESENT)',children:'Fictional Child One | 5',issueDate:'2026-11-18',captainName:'Fictional Captain',secretaryName:'Fictional Secretary'};
test('certificate ages use the selected issue date and reject invalid/future dates',()=>{
  assert.equal(printAge('2000-05-15','2026-05-14'),25);assert.equal(printAge('2000-05-15','2026-05-15'),26);
  assert.equal(printAge('2026-02-30','2026-11-18'),'');assert.equal(printAge('2027-01-01','2026-11-18'),'');
});
test('certificate requires both partners, birthdates, issue date, and signatories',()=>{
  assert.deepEqual(validateCohabitationPrint(example),{});
  const issues=validateCohabitationPrint({...example,partnerBirthdate:'',captainName:''});assert.ok(issues.partnerBirthdate);assert.ok(issues.captainName);
  assert.ok(validateCohabitationPrint({...example,children:'Child | unknown'}).children);
  assert.ok(validateCohabitationPrint({...example,children:Array(9).fill('Child | 5').join('\n')}).children);
});
test('print draft maps applicant values without copying internal staff remarks or example signatories',()=>{
  const draft=cohabitationDraft({values:example,staffRemarks:'Private staff remark'});
  assert.equal(draft.fullName,example.fullName);assert.equal(draft.remarks,'N/A');assert.equal(draft.captainName,'');assert.equal(draft.orNumber,'');
});
test('short letter output escapes input and leaves signature/seal areas empty',()=>{
  const html=buildCohabitationPrintHtml({...example,remarks:'<script>alert(1)</script>'});
  assert.ok(html.includes('size:8.5in 11in'));assert.ok(html.includes('DRAFT — FOR REVIEW'));
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));assert.ok(html.includes('Thumb mark'));
  assert.ok(!buildCohabitationPrintHtml(example,{draft:false}).includes('DRAFT — FOR REVIEW'));
});
