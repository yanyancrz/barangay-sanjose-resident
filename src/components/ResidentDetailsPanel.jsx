import { completeAddress, fullResidentName } from '../utils/registration';
import { ResidentDocumentList } from './ResidentDocuments';
// Reusable presentation; document access is authorized by the API.
export default function ResidentDetailsPanel({ resident, filesByDocumentId = {}, loadDocument, heading = fullResidentName(resident), showDocumentConfirmation = true }) {
  const residentId = String(resident.residentId || '');
  const shortId = residentId.length > 16 ? `${residentId.slice(0, 8)}…${residentId.slice(-4)}` : residentId;
  return <section className="resident-details-panel"><h2>{heading}</h2><p className="resident-id-summary"><span>Resident ID</span><code title={residentId}>{shortId || 'Not available'}</code></p><dl className="registration-review-grid">
    {[['Full Name', fullResidentName(resident)], ['Birthdate', resident.birthdate], ['Sex', resident.sex], ['Contact Number', resident.contactNumber], ['Email Address', resident.email], ['Complete Residential Address', completeAddress(resident.address)]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
  </dl><h3>Supporting documents</h3><ResidentDocumentList documents={resident.supportingDocuments} filesByDocumentId={filesByDocumentId} declaration={showDocumentConfirmation ? resident.informationMatchingDeclaration : undefined} loadDocument={loadDocument}/></section>;
}
