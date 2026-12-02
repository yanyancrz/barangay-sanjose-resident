import { useEffect, useId, useRef, useState } from 'react';
import { FileText, LoaderCircle, Replace, Trash2, UploadCloud } from 'lucide-react';
import { ACCEPTED_UPLOADS, uploadMimeType, validateUpload } from '../utils/registration';
import { DocumentPreview, useTemporaryFileUrl } from './ResidentDocuments';
export default function DocumentUpload({ label, file, error, onChange, onBusyChange, required = true, accept = ACCEPTED_UPLOADS, mimeTypes, helper }) {
  const input = useRef(null); const generation = useRef(0); const id = useId();
  const [dragging, setDragging] = useState(false); const [busy, setBusy] = useState(false); const [fileError, setFileError] = useState(''); const [preview, setPreview] = useState(false);
  const url = useTemporaryFileUrl(file);
  useEffect(() => () => { generation.current++; }, []);
  async function select(files) {
    const current = ++generation.current; setFileError('');
    if (files.length !== 1) { setBusy(false); onBusyChange(false); onChange(null); setFileError('Please select one file for this document.'); return; }
    const selected = files[0]; setBusy(true); onBusyChange(true); onChange(null);
    const issue = await validateUpload(selected) || (mimeTypes && !mimeTypes.includes(uploadMimeType(selected)) ? 'Select a JPG, JPEG or PNG image for your ID picture. PDF is not accepted for the picture.' : '');
    if (current !== generation.current) return;
    setBusy(false); onBusyChange(false);
    if (issue) setFileError(issue); else onChange(selected.type ? selected : new File([selected], selected.name, { type: uploadMimeType(selected), lastModified: selected.lastModified }));
  }
  const issue = fileError || error;
  return <section className="registration-upload"><h3 id={`${id}-label`}>{label} {required && <span aria-label="required">*</span>}</h3>
    <div className={`registration-dropzone ${dragging ? 'dragging' : ''} ${issue ? 'invalid' : ''}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false); }} onDrop={e => { e.preventDefault(); setDragging(false); select(e.dataTransfer.files); }}>
      <input ref={input} type="file" accept={accept} className="registration-file-input" tabIndex={-1} aria-labelledby={`${id}-label`} onChange={e => { if (e.target.files.length) select(e.target.files); e.target.value = ''; }}/>
      {file ? <><div className="registration-selected-file">{file.type.startsWith('image/') ? <img src={url} alt={`Selected ${label}`}/> : <FileText size={38}/>}<div><strong>{file.name}</strong><small>{(file.size / 1024 / 1024).toFixed(2)} MB · {file.type === 'application/pdf' ? 'PDF' : 'Image'}</small></div></div><div className="registration-file-actions"><button type="button" className="registration-button outline" onClick={() => setPreview(true)}>Preview</button><button type="button" className="registration-button outline" onClick={() => input.current.click()}><Replace size={16}/>Replace</button><button type="button" className="registration-button text" onClick={() => { generation.current++; setBusy(false); onBusyChange(false); setFileError(''); onChange(null); }}><Trash2 size={16}/>Remove</button></div></> : <><UploadCloud size={32}/><strong>Drag and drop your {label.toLowerCase()} here</strong><span>or choose a file from your device</span><button type="button" className="registration-button outline" aria-labelledby={`${id}-label ${id}-browse`} aria-invalid={!!issue} aria-describedby={`${id}-hint ${id}-error`} id={`${id}-browse`} onClick={() => input.current.click()} disabled={busy}>{busy ? <><LoaderCircle size={16} className="spin"/>Checking file…</> : 'Browse Files'}</button></>}
      <small id={`${id}-hint`}>{helper || 'JPG, JPEG, PNG, PDF · Maximum 5 MB per file'}</small>
    </div><p className="registration-error" id={`${id}-error`} role={issue ? 'alert' : undefined}>{issue}</p>
    {preview && file && <DocumentPreview document={{ documentType: label, fileName: file.name }} file={file} onClose={() => setPreview(false)}/>}
  </section>;
}
