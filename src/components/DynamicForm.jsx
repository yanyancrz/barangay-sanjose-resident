import DocumentUpload from './DocumentUpload';
import { useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Info, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { apiError } from '../services/api';
import { ageFromDate, validateFields } from '../utils/forms';
import WalkInAlert from './WalkInAlert';
export default function DynamicForm({ document, onSubmit, initialValues, requester, submitLabel }) {
  const { user: accountUser } = useAuth();
  const user = requester ?? accountUser;
  const [values, setValues] = useState({ ...user, requesterName: user.fullName, beneficiaryName: user.fullName, childName: user.fullName, beneficiaryIsSelf: 'yes', priority: [], ...initialValues, requester, submitLabelName: user.fullName });
  const [errors, setErrors] = useState({});
  const [review, setReview] = useState(false);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState('');
  const formRef = useRef(null);
  const uploadPolicy=!initialValues?document.uploadRequirements:null;
  const [uploads,setUploads]=useState({}),[checkingUploads,setCheckingUploads]=useState({});
  const selectedUploads=Object.entries(uploads).filter(([,file])=>file).map(([documentType,file])=>({documentType,file}));
  const checking=Object.values(checkingUploads).some(Boolean);
  const change = (id, value) => setValues(v => ({ ...v, [id]: value }));
  const changeBeneficiary = value => setValues(previous => ({
    ...previous, beneficiaryIsSelf: value, relationship: '',
    fullName: value === 'yes' ? user.fullName : '',
    beneficiaryName: value === 'yes' ? user.fullName : '',
    childName: value === 'yes' ? user.fullName : '',
    ...(requester ? { contactNumber: value === 'yes' ? user.contactNumber : '' } : {}),
    birthdate: value === 'yes' ? user.birthdate : '',
    birthplace: value === 'yes' ? user.birthplace : '',
  }));
  async function next(e) {
    e.preventDefault();
    const issues = validateFields(document, values);
    if(uploadPolicy&&(checking||selectedUploads.length<uploadPolicy.minimumFiles||uploadPolicy.requiredTypes.some(type=>!uploads[type])))issues.uploads=checking?'Please wait while the files are checked.':'Upload the required Barangay ID supporting document(s) before continuing.';
    setErrors(issues);
    if (Object.keys(issues).length) { setTimeout(() => formRef.current?.querySelector('[aria-invalid="true"]')?.focus(), 0); return; }
    if (submitLabel) { await save(); return; }
    setReview(true); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function submit(e) {
    e.preventDefault(); if (consent) await save();
  }
  async function save() {
    if (busy) return; setBusy(true); setFailure('');
    try {
      const submittedValues = { ...values };
      for (const f of document.fields.flatMap(s => s.fields)) if (f.type === 'age') submittedValues[f.id] = ageFromDate(values[f.source]);
      await onSubmit(submittedValues,selectedUploads);
    } catch (error) { setFailure(apiError(error, 'Your request could not be saved. Please try again.')); setBusy(false); }
  }
  const renderField = f => {
    const readOnly = f.id !== 'requesterName' && f.readOnly;
    const value = f.type === 'age' ? ageFromDate(values[f.source]) : values[f.id] ?? '';
    const props = { id: f.id, name: f.id, value, readOnly, 'aria-invalid': !!errors[f.id], 'aria-describedby': `${f.id}-hint`, onChange: e => change(f.id, e.target.value), min: f.min, max: f.pastOnly ? new Date().toLocaleDateString('en-CA') : f.max };
    return <div key={f.id} className={f.type === 'textarea' ? 'field full' : 'field'}><label htmlFor={f.id}>{f.label} {f.required && !readOnly && <span className="required">*</span>}</label>{f.type === 'textarea' ? <textarea {...props} rows={3}/> : f.type === 'select' ? <select {...props}><option value="">Select an option</option>{f.options.map(o => <option key={o}>{o}</option>)}</select> : <input {...props} type={f.type === 'age' ? 'text' : f.type} /> }<small id={`${f.id}-hint`} className={errors[f.id] ? 'error' : ''}>{errors[f.id] || f.helper || (readOnly ? f.type === 'age' ? 'Calculated from the birthdate.' : requester ? 'From the walk-in requester details.' : 'From your resident profile.' : '')}</small></div>;
  };
  return <>{!submitLabel && <div className="stepper"><span className="active"><b>{review ? <Check size={14}/> : '1'}</b>Fill in details</span><i/><span className={review ? 'active' : ''}><b>2</b>Review request</span><i/><span><b>3</b>Confirmation</span></div>}
    {document.formTemplatePending && <div className="notice"><Info size={19}/><span><strong>Provisional form.</strong> The printed template is pending. These fields and requirements need barangay confirmation.</span></div>}
    <form ref={formRef} onSubmit={review ? submit : next} noValidate className="request-form">
    {review ? <><div className="panel"><h2>Review your request</h2><p>Check the information below before submitting this request.</p><dl className="review-grid"><div><dt>Document</dt><dd>{document.name}</dd></div><div><dt>Requester</dt><dd>{user.fullName}</dd></div>{document.fields.flatMap(s => s.fields).map(f => <div key={f.id}><dt>{f.label}</dt><dd>{f.type === 'age' ? ageFromDate(values[f.source]) : values[f.id] || 'Not provided'}</dd></div>)}{values.beneficiaryIsSelf === 'no' && <div><dt>Relationship to requester</dt><dd>{values.relationship}</dd></div>}<div><dt>Priority assistance (self-declared)</dt><dd>{values.priority.join(', ') || 'None'}</dd></div></dl></div><section className="panel" hidden={!uploadPolicy}><h2>Barangay ID supporting documents</h2><ul>{selectedUploads.map(item=><li key={item.documentType}><strong>{item.documentType}</strong>: {item.file.name}</li>)}</ul></section><label className="check consent"><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)}/>{requester ? 'I reviewed the information with the walk-in resident.' : 'I have reviewed these details and confirm that they are accurate. This request is subject to barangay processing.'}</label></> : <>
    {document.helper && <div className="notice">{document.helper}</div>}
    {document.beneficiaryMode === 'choice' && <section className="panel"><h2>Who is this document for?</h2><p>The requester is {user.fullName}. Enter the beneficiary’s details in the form below.</p><div className="field"><label htmlFor="beneficiaryIsSelf">{requester ? 'Is the document for the requester?' : 'Is the document for yourself?'}</label><select id="beneficiaryIsSelf" value={values.beneficiaryIsSelf} onChange={e => changeBeneficiary(e.target.value)}><option value="yes">{requester ? 'Yes, for the requester' : 'Yes, for myself'}</option><option value="no">No, for another person</option></select></div>{values.beneficiaryIsSelf === 'no' && <div className="field"><label htmlFor="relationship">Kaugnayan (Relationship to Requester) <span className="required">*</span></label><input id="relationship" value={values.relationship || ''} onChange={e => change('relationship', e.target.value)} aria-invalid={!!errors.relationship}/><small className="error">{errors.relationship}</small></div>}</section>}
    {document.fields.map((s, i) => <section className="panel" key={s.title}><h2><span className="section-number">{String(i + 1).padStart(2, '0')}</span>{s.title}</h2><div className="form-grid">{s.fields.map(renderField)}</div></section>)}
    {uploadPolicy&&<section className="panel"><h2>Barangay ID requirements</h2><p>{uploadPolicy.helper}</p><p>These files will be attached privately to this request for authorized barangay staff. Profile documents are kept separately.</p>{errors.uploads&&(requester?<WalkInAlert title="Required files missing">{errors.uploads}</WalkInAlert>:<p className="error" role="alert">{errors.uploads}</p>)}<div className="form-grid">{uploadPolicy.options.map(type=><div key={type} className={uploadPolicy.requiredTypes.includes(type)?'field full':undefined}><DocumentUpload label={type} accept={uploadPolicy.fileRules?.[type]?.accept} mimeTypes={uploadPolicy.fileRules?.[type]?.mimeTypes} helper={uploadPolicy.fileRules?.[type]?.helper} required={uploadPolicy.requiredTypes.includes(type)} file={uploads[type]} onBusyChange={busy=>setCheckingUploads(old=>({...old,[type]:busy}))} onChange={file=>{setUploads(old=>({...old,[type]:file}));setErrors(old=>({...old,uploads:''}));}}/></div>)}</div></section>}
    {!!document.priorityOptions.length && <section className="panel"><h2>Priority assistance <span className="optional">Optional</span></h2><p>Self-declared. To be verified by barangay staff. Select only categories that apply to the beneficiary.</p><div className="priority-options">{document.priorityOptions.map(option => <label className="check" key={option}><input type="checkbox" checked={values.priority.includes(option)} onChange={e => change('priority', e.target.checked ? [...values.priority, option] : values.priority.filter(p => p !== option))}/>{option}</label>)}</div></section>}</>}
    {failure && (requester ? <WalkInAlert title="Could not save walk-in request">{failure}</WalkInAlert> : <p role="alert" className="error">{failure}</p>)}<div className="form-actions">{review ? <button className="button secondary" type="button" onClick={() => setReview(false)}><ArrowLeft size={17}/>Edit details</button> : <span className="muted">Fields marked <span className="required">*</span> are required.</span>}<button className="button primary" disabled={busy||checking||(review&&!consent)}>{busy ? <LoaderCircle className="spin" size={18}/> : null}{submitLabel || (review ? 'Submit request' : 'Review request')}<ArrowRight size={17}/></button></div></form></>;
}
