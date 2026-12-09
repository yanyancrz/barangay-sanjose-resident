import { LogoutLabel } from '../components/AuthActivity';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, ArrowRight, Check, CircleCheck, Info, LoaderCircle, LockKeyhole, UserRound } from 'lucide-react';
import logo from '../assets/barangay-san-jose.png';
import { acceptedIdTypes, addressFields, documentCombinations, initialRegistration, matchingDeclaration, matchingMessage, matchingTitle, personalFields, registrationSteps } from '../data/registrationConfig';
import { ACCEPTED_IMAGES, IMAGE_MIME_TYPES, buildResidentProfile, completeAddress, fullResidentName, validateRegistrationStep, validateUpload } from '../utils/registration';
import { useResidents } from '../context/ResidentContext';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../services/api';
import DocumentUpload from '../components/DocumentUpload';
import { ResidentDocumentList } from '../components/ResidentDocuments';
import '../registration.css';

export function RegistrationLayout({ children }) {
  const { logout, isLoggingOut } = useAuth(); const navigate = useNavigate(); const [logoutError, setLogoutError] = useState('');
  return <div className="registration-shell"><header className="registration-topbar"><Link to="/" className="registration-brand"><img src={logo} alt="Barangay San Jose logo" width="46" height="46"/><span>KABARANGAY<small>Barangay San Jose Document Request Portal</small></span></Link><button type="button" className="registration-home" disabled={isLoggingOut} aria-busy={isLoggingOut} onClick={async () => { try { await logout(); navigate("/login", { replace: true }); } catch { setLogoutError("Could not sign out. Please try again."); } }}><LogoutLabel/></button></header><main className="registration-main">{logoutError && <p className="registration-error" role="alert">{logoutError}</p>}{children}</main><footer className="registration-footer">Barangay San Jose · Serbisyong Makatao, Barangay na Makabago!</footer></div>;
}
const emptyDocuments = { option: 'A', idType: '', validId: null, validIdBack: null, selfieWithId: null, supportingFile: null, confirmed: false, idAddressDeclared: false };
function todayString() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export default function Registration() {
  const { account, refresh } = useAuth(); const navigate = useNavigate();
  const [step, setStep] = useState(0); const [values, setValues] = useState(() => ({ ...initialRegistration, email: account.email, address: { ...initialRegistration.address } }));
  const [documents, setDocuments] = useState(emptyDocuments); const [errors, setErrors] = useState({}); const [checking, setChecking] = useState({});
  const [submitting, setSubmitting] = useState(false); const [failure, setFailure] = useState(''); const [success, setSuccess] = useState(null);
  const { register } = useResidents(); const form = useRef(null); const heading = useRef(null); const submissionLock = useRef(false);
  useEffect(() => { heading.current?.focus(); window.scrollTo(0, 0); }, [step, success]);
  const combination = documentCombinations.find(option => option.id === documents.option);
  const idLabel = documents.idType || 'Valid ID';
  const anyChecking = Object.values(checking).some(Boolean);
  function editField(id, value, address = false) {
    setValues(previous => address ? { ...previous, address: { ...previous.address, [id]: value } } : { ...previous, [id]: value });
    setDocuments(previous => ({ ...previous, confirmed: false })); setErrors(previous => ({ ...previous, [id]: '' }));
  }
  function updateDocument(id, value) { setDocuments(previous => ({ ...previous, [id]: value, confirmed: id === 'confirmed' ? value : false })); setErrors(previous => ({ ...previous, [id]: '' })); }
  function showErrors(issues) {
    setErrors(issues); setTimeout(() => form.current?.querySelector('[aria-invalid="true"]')?.focus(), 0);
  }
  function next(event) {
    event.preventDefault(); if (anyChecking) return;
    const issues = validateRegistrationStep(step, values, documents);
    if (Object.keys(issues).length) { showErrors(issues); return; }
    setErrors({}); setStep(previous => previous + 1);
  }
  async function submit(event) {
    event.preventDefault(); if (submissionLock.current || anyChecking) return;
    const allIssues = [0, 1, 2].map(index => validateRegistrationStep(index, values, documents));
    const invalidStep = allIssues.findIndex(issues => Object.keys(issues).length);
    if (invalidStep >= 0) { setStep(invalidStep); showErrors(allIssues[invalidStep]); return; }
    submissionLock.current = true; setSubmitting(true); setFailure('');
    try {
      // Recheck the selected bytes at submission as well as selection time.
      for (const [slot, file] of [['validId', documents.validId], ['validIdBack', documents.validIdBack], ['selfieWithId', documents.selfieWithId], ...(combination.additionalType ? [['supportingFile', documents.supportingFile]] : [])]) {
        const issue = await validateUpload(file, slot === 'selfieWithId' ? IMAGE_MIME_TYPES : undefined);
        if (issue) { setStep(2); showErrors({ [slot]: issue }); return; }
      }
      const profile = await register(values, documents); setSuccess(profile); setDocuments(emptyDocuments);
    } catch (error) { setFailure(apiError(error)); }
    finally { submissionLock.current = false; setSubmitting(false); }
  }
  function renderField(field, isAddress = false) {
    const inputId = `registration-${field.id}`;
    const props = { id: inputId, name: field.id, value: (isAddress ? values.address : values)[field.id], onChange: event => editField(field.id, event.target.value, isAddress), required: !field.optional, readOnly: field.readOnly || field.id === 'email', autoComplete: field.autoComplete, 'aria-invalid': !!errors[field.id], 'aria-describedby': `${inputId}-hint`, maxLength: field.type === 'tel' ? 13 : field.id === 'suffix' ? 30 : field.type === 'date' ? undefined : 160 };
    return <div className="registration-field" key={field.id}><label htmlFor={inputId}>{field.label}{field.optional ? <span className="registration-optional"> (optional)</span> : <span className="registration-required"> *</span>}</label>{field.options ? <select {...props}><option value="">Select an option</option>{field.options.map(option => <option key={option}>{option}</option>)}</select> : <input {...props} type={field.type || 'text'} max={field.type === 'date' ? todayString() : undefined}/> }<small id={`${inputId}-hint`} className={errors[field.id] ? 'registration-error' : ''}>{errors[field.id] || field.helper || (field.readOnly ? 'This portal serves Barangay San Jose, Rodriguez, Rizal.' : '')}</small></div>;
  }
  if (success) return <RegistrationLayout><section className="registration-card registration-success"><span className="registration-success-icon"><CircleCheck size={45}/></span><p className="registration-eyebrow">RESIDENT PROFILE READY</p><h1 ref={heading} tabIndex={-1}>Profile setup complete!</h1><p>Your resident information and supporting documents have been saved to your account. You can now access barangay document services. No admin approval is required.</p><div className="registration-info"><Info size={21}/><span>Your information matching confirmation is a self-declaration. Document authenticity has not been automatically verified.</span></div><p className="registration-reference">Resident ID: <strong>{success.residentId}</strong></p><button className="registration-button primary" onClick={async () => { const session = await refresh(); if (session?.profileComplete) navigate('/', { replace: true }); }}>Go to Dashboard<ArrowRight size={17}/></button></section></RegistrationLayout>;
  const review = step === 3 ? buildResidentProfile(values, documents, { residentId: 'DEMO-PREVIEW', documentIds: ['review-valid-id', 'review-valid-id-back', 'review-selfie-with-id', 'review-supporting-file'], uploadedAt: null }) : null;
  return <RegistrationLayout><div className="registration-intro"><span className="registration-eyebrow">PROFILE SETUP</span><h1 ref={heading} tabIndex={-1}>Set up your resident profile</h1><p>Complete your resident information once to start using barangay services.</p><p className="registration-demo-label">Frontend demo · Use fictional details and sample documents only.</p></div>
    <ol className="registration-stepper" aria-label="Registration progress">{registrationSteps.map((label, index) => <li key={label} className={step === index ? 'current' : step > index ? 'complete' : ''} aria-current={step === index ? 'step' : undefined}><span>{step > index ? <Check size={17}/> : index + 1}</span><strong>{label}</strong></li>)}</ol>
    <form ref={form} className="registration-card" noValidate onSubmit={step === 3 ? submit : next}>
      <div className="registration-section-title"><span><UserRound size={21}/></span><div><p>STEP {step + 1} OF 4</p><h2>{registrationSteps[step]}</h2></div></div>
      {step < 2 && <><p className="registration-helper">Enter the details shown on your identification and residency documents. Fields marked * are required.</p><div className="registration-fields">{(step === 0 ? personalFields : addressFields).map(field => renderField(field, step === 1))}</div></>}
      {step === 2 && <>
        <div className="registration-warning" role="note"><AlertTriangle size={25}/><div><strong>{matchingTitle}</strong><p>{matchingMessage}</p></div></div>
        <label className="registration-check"><input type="checkbox" checked={documents.confirmed} onChange={e => updateDocument('confirmed', e.target.checked)} aria-invalid={!!errors.confirmed} aria-describedby="matching-error"/><span>{matchingDeclaration}</span></label><p id="matching-error" className="registration-error">{errors.confirmed}</p><p className="registration-helper">This is your declaration only. KABARANGAY does not automatically verify authenticity or match your information. Changing your details or selected documents requires a new confirmation.</p>
        <fieldset className="registration-combinations"><legend>Choose your document combination</legend>{documentCombinations.map(option => <label key={option.id} className={documents.option === option.id ? 'selected' : ''}><input type="radio" name="document-option" value={option.id} checked={documents.option === option.id} onChange={() => { setDocuments(previous => ({ ...previous, option: option.id, supportingFile: null, idAddressDeclared: false, confirmed: false })); setChecking(previous => ({ ...previous, supportingFile: false })); setErrors({}); }}/><span><strong>Option {option.id}: {option.title}</strong><small>{option.description}</small></span></label>)}</fieldset>
        <div className="registration-field"><label htmlFor="id-type">Valid ID type <span className="registration-required">*</span></label><select id="id-type" value={documents.idType} disabled={anyChecking} onChange={e => {
          const idType = e.target.value;
          setDocuments(previous => ({ ...previous, idType, validId: null, validIdBack: null, selfieWithId: null, idAddressDeclared: false, confirmed: false }));
          setErrors({});
        }} aria-invalid={!!errors.idType} aria-describedby="id-type-hint"><option value="">Select your ID type</option>{acceptedIdTypes.map(type => <option key={type}>{type}</option>)}</select><small id="id-type-hint" className={errors.idType ? 'registration-error' : ''}>{errors.idType || 'TIN ID is not accepted. Staff may advise on other accepted identification.'}</small></div>
        {documents.option === 'A' && <><label className="registration-check"><input type="checkbox" checked={documents.idAddressDeclared} onChange={e => updateDocument('idAddressDeclared', e.target.checked)} aria-invalid={!!errors.idAddressDeclared} aria-describedby="address-declaration-error"/><span>My selected valid ID shows my Barangay San Jose residential address.</span></label><p id="address-declaration-error" className="registration-error">{errors.idAddressDeclared}</p></>}
        <div className="registration-upload-grid"><DocumentUpload key={idLabel + '-front'} label={idLabel + ' (Front)'} file={documents.validId} error={errors.validId} onChange={file => updateDocument('validId', file)} onBusyChange={busy => setChecking(previous => ({ ...previous, validId: busy }))}/>
          <DocumentUpload
            key={idLabel + '-back'}
            label={idLabel + ' (Back)'}
            file={documents.validIdBack}
            error={errors.validIdBack}
            onChange={file => updateDocument('validIdBack', file)}
            onBusyChange={busy => setChecking(previous => ({ ...previous, validIdBack: busy }))}
          />
          <DocumentUpload
            key={idLabel + '-selfie'}
            label="Selfie with ID"
            accept={ACCEPTED_IMAGES}
            mimeTypes={IMAGE_MIME_TYPES}
            helper="Hold the same valid ID you uploaded beside your face. Keep your face and the ID details clear. JPG, JPEG, or PNG, up to 5 MB."
            file={documents.selfieWithId}
            error={errors.selfieWithId}
            onChange={file => updateDocument('selfieWithId', file)}
            onBusyChange={busy => setChecking(previous => ({ ...previous, selfieWithId: busy }))}
          />
          {combination.additionalType && <DocumentUpload key={documents.option} label={combination.additionalType} file={documents.supportingFile} error={errors.supportingFile} onChange={file => updateDocument('supportingFile', file)} onBusyChange={busy => setChecking(previous => ({ ...previous, supportingFile: busy }))}/>}</div>
        <div className="registration-privacy"><LockKeyhole size={22}/><div><strong>Your documents and privacy</strong><p>Documents are collected for identity and residency reference. Selected files stay in temporary memory until you submit. The backend stores submitted files privately and links them to your account. Access requires server authorization. Documents are not stored in localStorage or sessionStorage. Profile setup does not require admin approval.</p></div></div>
      </>}
      {step === 3 && <><div className="registration-warning"><AlertTriangle size={23}/><p>Please review your registration details carefully. Your information should match your submitted identification and supporting documents.</p></div><div className="registration-review-heading"><h3>Personal information</h3><button type="button" onClick={() => setStep(0)}>Edit</button></div><dl className="registration-review-grid">{[['Full Name', fullResidentName(values)], ['Birthdate', values.birthdate], ['Sex', values.sex], ['Contact Number', values.contactNumber], ['Email Address', values.email]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><div className="registration-review-heading"><h3>Address</h3><button type="button" onClick={() => setStep(1)}>Edit</button></div><p className="registration-review-address">{completeAddress(values.address)}</p><div className="registration-review-heading"><h3>Supporting documents</h3><button type="button" onClick={() => setStep(2)}>Edit</button></div><ResidentDocumentList documents={review.profile.supportingDocuments} filesByDocumentId={review.filesByDocumentId} declaration={review.profile.informationMatchingDeclaration}/><div className="registration-info"><Info size={20}/><p>Your profile and selected documents will be submitted to the server when you finish setup. No admin approval is required.</p></div></>}
      {Object.values(errors).some(Boolean) && <p className="registration-error registration-error-summary" role="alert">Please complete the highlighted fields before continuing.</p>}{failure && <p role="alert" className="registration-error">{failure}</p>}
      <div className="registration-actions">{step > 0 ? <button type="button" className="registration-button outline" disabled={submitting || anyChecking} onClick={() => { setErrors({}); setStep(previous => previous - 1); }}><ArrowLeft size={17}/>Back</button> : <span className="registration-helper">Signed in as {account.username}</span>}<button className="registration-button primary" disabled={anyChecking || submitting}>{submitting ? <LoaderCircle size={17} className="spin"/> : null}{step === 3 ? 'Finish profile setup' : 'Continue'}<ArrowRight size={17}/></button></div>
    </form></RegistrationLayout>;
}

