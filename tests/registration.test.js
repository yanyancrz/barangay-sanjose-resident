import test from 'node:test';
import assert from 'node:assert/strict';
import { acceptedIdTypes, initialRegistration } from '../src/data/registrationConfig.js';
import { MAX_FILE_SIZE, buildResidentProfile, completeAddress, fullResidentName, validateRegistrationStep, validateUpload } from '../src/utils/registration.js';
import { filterResidents, mockResidents } from '../src/data/mockResidents.js';
const png = () => new File([new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])], 'demo.png', { type: 'image/png' });
const pdf = () => new File(['%PDF-1.4\nDemo only'], 'demo.pdf', { type: 'application/pdf' });
const values = { ...initialRegistration, firstName: 'Demo', middleName: 'N/A', lastName: 'Resident', birthdate: '2000-05-15', sex: 'Female', contactNumber: '+639123456789', email: 'demo@example.com', address: { ...initialRegistration.address, houseNumber: '123', street: 'Sample Street', subdivision: 'Sample Purok' } };
const files = option => ({ option, validId: png(), supportingFile: option === 'A' ? null : pdf(), idType: acceptedIdTypes[0], idAddressDeclared: option === 'A', confirmed: true });
test('registration validates all basic fields and address without a password or approval gate', () => {
  assert.deepEqual(validateRegistrationStep(0, values), {});
  assert.deepEqual(validateRegistrationStep(1, values), {});
  assert.ok(validateRegistrationStep(0, { ...values, firstName: ' ', email: 'invalid', contactNumber: '123', birthdate: '2999-01-01' }).birthdate);
  assert.ok(validateRegistrationStep(1, { ...values, address: { ...values.address, street: '' } }).street);
});
test('all three document combinations have their own required documents', () => {
  for (const option of ['A', 'B', 'C']) assert.deepEqual(validateRegistrationStep(2, values, files(option)), {});
  assert.ok(validateRegistrationStep(2, values, { ...files('A'), validId: null }).validId);
  assert.ok(validateRegistrationStep(2, values, { ...files('A'), idAddressDeclared: false }).idAddressDeclared);
  for (const option of ['B', 'C']) assert.ok(validateRegistrationStep(2, values, { ...files(option), supportingFile: null }).supportingFile);
});
test('matching confirmation and supported ID selection are mandatory; TIN ID is excluded', () => {
  assert.equal(acceptedIdTypes.includes('TIN ID'), false);
  assert.ok(validateRegistrationStep(2, values, { ...files('B'), idType: 'TIN ID' }).idType);
  assert.ok(validateRegistrationStep(2, values, { ...files('B'), confirmed: false }).confirmed);
  assert.ok(validateRegistrationStep(2, values, { ...files('A'), option: 'invalid' }).option);
});
test('uploads accept JPG, JPEG, PNG and PDF with matching bytes', async () => {
  for (const file of [png(), pdf(), new File([new Uint8Array([0xff,0xd8,0xff,0xdb])], 'demo.jpg', { type: 'image/jpeg' }), new File([new Uint8Array([0xff,0xd8,0xff,0xdb])], 'demo.jpeg', { type: 'image/jpeg' })]) assert.equal(await validateUpload(file), '');
});
test('uploads reject empty, oversized, mismatched, unsupported and unreadable files', async () => {
  assert.match(await validateUpload(new File([], 'empty.png', { type: 'image/png' })), /empty/);
  assert.match(await validateUpload(new File([new Uint8Array(MAX_FILE_SIZE + 1)], 'large.png', { type: 'image/png' })), /5 MB/);
  assert.match(await validateUpload(new File(['not an image'], 'fake.png', { type: 'image/png' })), /content/);
  assert.match(await validateUpload(new File(['<svg/>'], 'fake.svg', { type: 'image/svg+xml' })), /JPG/);
  assert.match(await validateUpload(new File(['%PDF-1.4'], 'fake.png', { type: 'application/pdf' })), /JPG/);
  assert.match(await validateUpload({ name: 'bad.png', type: 'image/png', size: 20, slice() { throw Error('unreadable'); } }), /could not be read/);
});
test('5 MB boundary and empty browser MIME are handled using content checks', async () => {
  const bytes = new Uint8Array(MAX_FILE_SIZE); bytes.set([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]);
  assert.equal(await validateUpload(new File([bytes], 'demo.png', { type: 'image/png' })), '');
  assert.equal(await validateUpload(new File(['%PDF-1.4'], 'demo.pdf')), '');
});
test('resident metadata is serializable while original File objects stay in a separate temporary map', () => {
  const documents = files('B');
  const result = buildResidentProfile(values, documents, { residentId: 'RES-DEMO', documentIds: ['DOC-1', 'DOC-2'], uploadedAt: '2026-11-17T00:00:00.000Z' });
  assert.equal(result.profile.supportingDocuments.length, 2);
  assert.equal(result.profile.supportingDocuments[1].documentType, 'HOA Certification');
  assert.equal(result.profile.informationMatchingDeclaration.verificationStatus, 'self-declared');
  assert.equal(result.filesByDocumentId['DOC-1'], documents.validId);
  assert.equal(result.filesByDocumentId['DOC-2'], documents.supportingFile);
  assert.equal(result.profile.supportingDocuments[0].storageStatus, 'temporary');
  assert.equal('file' in result.profile.supportingDocuments[0], false);
  assert.equal('url' in result.profile.supportingDocuments[0], false);
  assert.deepEqual(JSON.parse(JSON.stringify(result.profile)), result.profile);
});
test('option A omits residual supporting files and option C labels proof of billing', () => {
  const meta = { residentId: 'DEMO', documentIds: ['1', '2'], uploadedAt: null };
  assert.equal(buildResidentProfile(values, { ...files('A'), supportingFile: pdf() }, meta).profile.supportingDocuments.length, 1);
  assert.equal(buildResidentProfile(values, files('C'), meta).profile.supportingDocuments[1].documentType, 'Proof of Billing');
});
test('reusable resident search and address/name formatters support future details presentation', () => {
  assert.equal(filterResidents(mockResidents, 'DEMO-RES-0001').length, 1);
  assert.equal(filterResidents(mockResidents, 'dela cruz').length, 1);
  assert.equal(filterResidents(mockResidents, 'nonexistent').length, 0);
  assert.equal(fullResidentName(values), 'Demo Resident');
  assert.match(completeAddress(values.address), /Barangay San Jose, Rodriguez, Rizal/);
});
