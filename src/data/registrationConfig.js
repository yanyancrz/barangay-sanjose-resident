export const registrationSteps = ['Basic information', 'Address information', 'Upload Supporting Documents', 'Review profile'];
export const personalFields = [
  { id: 'firstName', label: 'First Name', autoComplete: 'given-name' },
  { id: 'middleName', label: 'Middle Name', autoComplete: 'additional-name', helper: 'If you have no middle name, enter N/A.' },
  { id: 'lastName', label: 'Last Name', autoComplete: 'family-name' },
  { id: 'suffix', label: 'Suffix', optional: true, helper: 'Optional, for example Jr. or III.' },
  { id: 'birthdate', label: 'Birthdate', type: 'date', autoComplete: 'bday' },
  { id: 'sex', label: 'Sex', options: ['Female', 'Male', 'Prefer to specify with barangay staff'] },
  { id: 'contactNumber', label: 'Contact Number', type: 'tel', autoComplete: 'tel', helper: 'Use 09XXXXXXXXX or +639XXXXXXXXX.' },
  { id: 'email', label: 'Email Address', type: 'email', autoComplete: 'email' },
];
export const addressFields = [
  { id: 'houseNumber', label: 'House Number', helper: 'Enter N/A if your residence has no house number.' },
  { id: 'street', label: 'Street', autoComplete: 'address-line1' },
  { id: 'subdivision', label: 'Subdivision / Purok', autoComplete: 'address-line2' },
  { id: 'barangay', label: 'Barangay', readOnly: true },
  { id: 'municipality', label: 'Municipality', readOnly: true, autoComplete: 'address-level2' },
  { id: 'province', label: 'Province', readOnly: true, autoComplete: 'address-level1' },
];
// The portal's supplied San Jose logo identifies Rodriguez, Rizal.
export const initialRegistration = {
  firstName: '', middleName: '', lastName: '', suffix: '', birthdate: '', sex: '', contactNumber: '', email: '',
  address: { houseNumber: '', street: '', subdivision: '', barangay: 'San Jose', municipality: 'Rodriguez', province: 'Rizal' },
};
export const BARANGAY_ID = 'Barangay ID';
export const acceptedIdTypes = ["Philippine National ID", "Driver’s License", 'Passport', 'UMID', 'SSS ID', 'GSIS ID', 'Postal ID', 'Voter’s ID', 'Senior Citizen ID', 'PWD ID', 'PhilHealth ID', 'Pag-IBIG ID', 'TIN ID', BARANGAY_ID];
export const documentCombinations = [
  { id: 'A', title: 'Valid ID with Barangay San Jose address', description: 'Upload a valid ID showing your Barangay San Jose residential address. Hold that same ID in your selfie.', additionalType: null },
  { id: 'B', title: 'Valid ID + HOA Certification', description: 'The HOA Certification confirms your Barangay San Jose residency.', additionalType: 'HOA Certification' },
  { id: 'C', title: 'Valid ID + Proof of Billing', description: 'The bill shows your Barangay San Jose residential address.', additionalType: 'Proof of Billing' },
];
export const matchingTitle = 'Important: Make Sure Your Information Matches';
export const matchingMessage = 'Please ensure that the personal information you entered during registration, including your full name, birthdate, and residential address, matches the information shown on your valid ID and supporting documents, where applicable. Incorrect or inconsistent information may cause issues when requesting barangay documents.';
export const matchingDeclaration = 'I confirm that the information I provided is accurate and matches my uploaded identification and supporting documents, where applicable.';
