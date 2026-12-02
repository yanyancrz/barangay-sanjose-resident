// Entirely fictional metadata. There are no identity images or public file URLs.
export const mockResidents = [{
  residentId: 'DEMO-RES-0001', firstName: 'Juan', middleName: 'Santos', lastName: 'Dela Cruz', suffix: '',
  fullName: 'Juan Santos Dela Cruz', birthdate: '2000-05-15', sex: 'Male', contactNumber: '09123456789', email: 'juan@example.com',
  address: { houseNumber: '123', street: 'Sample Street', subdivision: 'Sample Purok', barangay: 'San Jose', municipality: 'Rodriguez', province: 'Rizal' },
  documentCombination: 'B', isDemo: true,
  informationMatchingDeclaration: { confirmed: true, declaredAt: '2026-11-17T00:00:00.000Z', verificationStatus: 'self-declared' },
  supportingDocuments: [
    { documentId: 'DEMO-DOC-001', documentType: 'Valid ID', idType: 'Philippine National ID', fileName: 'demo-valid-id.png', mimeType: 'image/png', uploadedAt: '2026-11-17T00:00:00.000Z', storageStatus: 'demo-metadata', isDemo: true },
    { documentId: 'DEMO-DOC-002', documentType: 'HOA Certification', fileName: 'demo-hoa-certification.pdf', mimeType: 'application/pdf', uploadedAt: '2026-11-17T00:00:00.000Z', storageStatus: 'demo-metadata', isDemo: true },
  ],
}];
export function filterResidents(residents, query) {
  const term = query.trim().toLowerCase();
  return residents.filter(resident => `${resident.residentId} ${resident.firstName} ${resident.middleName} ${resident.lastName} ${resident.fullName}`.toLowerCase().includes(term));
}
