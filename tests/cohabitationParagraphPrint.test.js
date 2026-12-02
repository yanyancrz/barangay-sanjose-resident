import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cohabitationParagraphDraft, validateCohabitationParagraphPrint, buildCohabitationParagraphPrintHtml } from '../src/utils/cohabitationParagraphPrint.js';

const example={fullName:'Fictional Partner One',partnerName:'Fictional Partner Two',address:'123 Sample Street, Barangay San Jose',firstAge:'25',partnerAge:'29',cohabitationSince:'2021',issueDate:'2026-11-18',captainName:'Fictional Captain',secretaryName:'Fictional Secretary',validityDays:'45'};
test('paragraph cohabitation draft preserves source values without inventing a year, ages, or signatories',()=>{
  const data=cohabitationParagraphDraft({values:{fullName:example.fullName,partnerName:example.partnerName,children:'Fictional Child | 5'}});
  assert.equal(data.cohabitationSince,'');assert.equal(data.partnerAge,'');assert.equal(data.captainName,'');assert.equal(data.secretaryName,'');assert.equal(data.children,'Fictional Child | 5');
});
test('paragraph cohabitation validates ages, actual starting year, and issue information',()=>{
  assert.deepEqual(validateCohabitationParagraphPrint(example),{});
  assert.ok(validateCohabitationParagraphPrint({...example,cohabitationSince:'2027'}).cohabitationSince);
  assert.ok(validateCohabitationParagraphPrint({...example,firstAge:'-1'}).firstAge);
  assert.ok(validateCohabitationParagraphPrint({...example,partnerAge:''}).partnerAge);
  assert.ok(validateCohabitationParagraphPrint({...example,validityDays:'0'}).validityDays);
});
test('paragraph format matches the second sample without children, thumbprint, or a specific request-purpose disclosure',()=>{
  const html=buildCohabitationParagraphPrintHtml({...example,fullName:'<script>bad</script>',purpose:'Private request purpose',children:'Child | 5'});
  assert.ok(html.includes('CERTIFICATE OF COHABITATION'));assert.ok(html.includes('since 2021 up to present'));assert.ok(html.includes('whatever legal purpose'));assert.ok(html.includes('Noted by:'));assert.ok(html.includes('Forty-five (45)'));
  assert.ok(html.includes('&lt;script&gt;'));assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img'));assert.ok(!html.includes('Thumb mark'));assert.ok(!html.includes('Signature over'));assert.ok(!html.includes('Name of Children'));assert.ok(!html.includes('Private request purpose'));
});
