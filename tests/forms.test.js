import test from 'node:test';
import assert from 'node:assert/strict';
import { ageFromDate, validateFields } from '../src/utils/forms.js';
import { documentTypes } from '../src/data/documentTypes.js';
test('catalog contains twelve unique services and mandated provisional forms', () => {
  assert.equal(documentTypes.length, 12);
  assert.equal(new Set(documentTypes.map(d => d.id)).size, 12);
  for (const id of ['residency', 'id-renewal']) assert.equal(documentTypes.find(d => d.id === id).formTemplatePending, true);
});

test('Barangay ID new and renewal require an image-only 1x1 picture plus one supporting proof',()=>{
  for(const id of ['id-new','id-renewal']){
    const policy=documentTypes.find(type=>type.id===id).uploadRequirements;
    assert.equal(policy.minimumFiles,2);
    assert.deepEqual(policy.requiredTypes,['1x1 ID Photo']);
    assert.equal(policy.options.length,5);
    assert.deepEqual(policy.fileRules['1x1 ID Photo'].mimeTypes,['image/jpeg','image/png']);
    assert.doesNotMatch(policy.fileRules['1x1 ID Photo'].accept,/pdf/i);
  }
});
test('priority categories mirror supplied form lists', () => {
  assert.deepEqual(documentTypes.filter(d => d.priorityOptions.length).map(d => d.id), ['clearance', 'indigency', 'guardianship']);
});
test('age respects birthday boundaries and future dates', () => {
  const today = new Date('2026-11-17T12:00:00');
  assert.equal(ageFromDate('2000-11-18', today), 25);
  assert.equal(ageFromDate('2000-11-17', today), 26);
  assert.equal(ageFromDate('2027-01-01', today), '');
});
test('Philippine mobile formats, optional values, and emergency contact are validated', () => {
  const doc = { fields: [{ fields: [{ id: 'phone', type: 'tel', required: true }, { id: 'emergency', type: 'tel', required: false }] }] };
  for (const phone of ['09123456789', '+639123456789']) assert.deepEqual(validateFields(doc, { phone }), {});
  assert.ok(validateFields(doc, { phone: '123' }).phone);
  assert.ok(validateFields(doc, { phone: '09123456789', emergency: 'invalid' }).emergency);
});
test('relationship is required for another beneficiary only', () => {
  const doc = { fields: [], beneficiaryMode: 'choice' };
  assert.ok(validateFields(doc, { beneficiaryIsSelf: 'no' }).relationship);
  assert.deepEqual(validateFields(doc, { beneficiaryIsSelf: 'yes' }), {});
  assert.deepEqual(validateFields(doc, { beneficiaryIsSelf: 'no', relationship: 'Parent' }), {});
});
test('birth dates, required fields, numeric ranges and select options are checked', () => {
  const doc = { fields: [{ fields: [{ id: 'name', required: true }, { id: 'birth', type: 'date', pastOnly: true }, { id: 'years', type: 'number', min: 0, max: 120 }, { id: 'choice', options: ['Allowed'] }] }] };
  const errors = validateFields(doc, { name: '  ', birth: '2999-01-01', years: '-1', choice: 'Other' });
  assert.deepEqual(Object.keys(errors), ['name', 'birth', 'years', 'choice']);
});
