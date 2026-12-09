import { acceptedIdTypes, addressFields, documentCombinations, personalFields } from '../data/registrationConfig.js';
export const MAX_FILE_SIZE = 5 * 1024 * 1024;
export const ACCEPTED_UPLOADS = '.jpg,.jpeg,.png,.pdf';
export const ACCEPTED_IMAGES = '.jpg,.jpeg,.png';
export const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png'];
const fileTypes = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', pdf: 'application/pdf' };
export const uploadMimeType = file => file.type || fileTypes[file.name.split('.').pop().toLowerCase()];
export function fullResidentName(resident) {
  return [resident.firstName, resident.middleName?.toUpperCase() === 'N/A' ? '' : resident.middleName, resident.lastName, resident.suffix].filter(Boolean).join(' ');
}
export function completeAddress(address) {
  return [address.houseNumber, address.street, address.subdivision, `Barangay ${address.barangay}`, address.municipality, address.province].filter(Boolean).join(', ');
}
export function validateRegistrationStep(step, values, documents = {}) {
  const errors = {};
  const fields = step === 0 ? personalFields : step === 1 ? addressFields : [];
  for (const field of fields) {
    const value = String((step === 1 ? values.address : values)?.[field.id] ?? '').trim();
    if (!field.optional && !value) errors[field.id] = `Please enter your ${field.label.toLowerCase()}.`;
    else if (value && field.options && !field.options.includes(value)) errors[field.id] = 'Please select an available option.';
  }
  if (step === 0) {
    if (values.contactNumber && !/^(09\d{9}|\+639\d{9})$/.test(values.contactNumber.trim())) errors.contactNumber = 'Use 09XXXXXXXXX or +639XXXXXXXXX.';
    if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) errors.email = 'Please enter a valid email address.';
    if (values.birthdate && (Number.isNaN(Date.parse(values.birthdate)) || new Date(`${values.birthdate}T00:00:00`) > new Date())) errors.birthdate = 'Enter a valid birthdate that is not in the future.';
  }
  if (step === 1 && values.address?.barangay !== 'San Jose') errors.barangay = 'This portal serves Barangay San Jose.';
  if (step === 2) {
    const combination = documentCombinations.find(option => option.id === documents.option);
    if (!combination) errors.option = 'Select a document combination.';
    if (!acceptedIdTypes.includes(documents.idType)) errors.idType = 'Select an accepted valid ID type. TIN ID is not accepted.';
    if (!documents.validId) errors.validId = 'Please upload the front of your valid ID.';
    if (!documents.validIdBack) errors.validIdBack = 'Please upload the back of your valid ID.';
    if (!documents.selfieWithId) errors.selfieWithId = 'Please select a selfie holding your valid ID.';
    if (combination?.additionalType && !documents.supportingFile) errors.supportingFile = `Please select your ${combination.additionalType} file.`;
    if (documents.option === 'A' && !documents.idAddressDeclared) errors.idAddressDeclared = 'Confirm that your ID shows your Barangay San Jose address, or choose option B or C.';
    if (!documents.confirmed) errors.confirmed = 'Please confirm the information matching declaration before proceeding.';
  }
  return errors;
}
export async function validateUpload(file, mimeTypes) {
  if (!file) return 'Please select a file.';
  if (file.size === 0) return 'This file is empty. Please select another file.';
  if (file.size > MAX_FILE_SIZE) return 'This file exceeds 5 MB. Please select a smaller file.';
  const extension = file.name.split('.').pop().toLowerCase();
  const expectedType = fileTypes[extension];
  if (mimeTypes && !mimeTypes.includes(expectedType)) return 'Select a JPG, JPEG, or PNG image.';
  if (!expectedType || (file.type && file.type !== expectedType)) return 'Select a JPG, JPEG, PNG, or PDF file.';
  try {
    const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer());
    const signature = extension === 'pdf' ? [0x25, 0x50, 0x44, 0x46, 0x2d] : extension === 'png' ? [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] : [0xff, 0xd8, 0xff];
    if (!signature.every((byte, index) => bytes[index] === byte)) return 'The file content does not match its file type. Please select another file.';
  } catch { return 'This file could not be read. Please select it again.'; }
  return '';
}
export function buildResidentProfile(values, documents, { residentId, documentIds, uploadedAt }) {
  const combination = documentCombinations.find(option => option.id === documents.option);
  const files = [
    { documentType: documents.idType + ' (Front)', idType: documents.idType, file: documents.validId },
    { documentType: documents.idType + ' (Back)', idType: documents.idType, file: documents.validIdBack },
    { documentType: 'Selfie with ID', file: documents.selfieWithId },
  ];
  if (combination.additionalType) files.push({ documentType: combination.additionalType, file: documents.supportingFile });
  const filesByDocumentId = {};
  const supportingDocuments = files.map((entry, index) => {
    const documentId = documentIds[index]; filesByDocumentId[documentId] = entry.file;
    return { documentId, documentType: entry.documentType, idType: entry.idType || null, fileName: entry.file.name, mimeType: entry.file.type || fileTypes[entry.file.name.split('.').pop().toLowerCase()], fileSize: entry.file.size, uploadedAt, storageStatus: 'temporary', isDemo: true };
  });
  return {
    profile: { ...values, address: { ...values.address }, residentId, fullName: fullResidentName(values), supportingDocuments, documentCombination: documents.option, informationMatchingDeclaration: { confirmed: documents.confirmed, declaredAt: uploadedAt, verificationStatus: 'self-declared' }, createdAt: uploadedAt, isDemo: true },
    filesByDocumentId,
  };
}
