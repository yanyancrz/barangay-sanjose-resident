import { useEffect, useId, useRef, useState } from 'react';
import { Eye, FileImage, FileText, X } from 'lucide-react';
import { residentService } from '../services/residentService';
import { apiError } from '../services/api';
export function useTemporaryFileUrl(file) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!file) { setUrl(''); return; }
    const next = URL.createObjectURL(file); setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  return url;
}
function FileThumbnail({ file, name }) {
  const url = useTemporaryFileUrl(file);
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [file]);
  return <div className="resident-file-thumbnail">{file && file.type.startsWith('image/') && url && !failed ? <img src={url} alt={`Preview of ${name}`} onError={() => setFailed(true)}/> : file?.type === 'application/pdf' ? <FileText size={30} aria-label="PDF document"/> : <FileImage size={30}/>}</div>;
}
export function DocumentPreview({ document, file, onClose }) {
  const dialog = useRef(null); const titleId = useId(); const url = useTemporaryFileUrl(file);
  useEffect(() => { dialog.current?.showModal(); }, []);
  return <dialog ref={dialog} className="resident-preview-dialog" aria-labelledby={titleId} onCancel={onClose} onClose={onClose}>
    <header><div><h2 id={titleId}>{document.documentType}</h2><p>{document.fileName}</p></div><button type="button" autoFocus className="registration-icon-button" onClick={() => dialog.current.close()} aria-label="Close file preview"><X size={22}/></button></header>
    {!file ? <div className="resident-demo-document"><FileText size={42}/><strong>DEMO DOCUMENT · NOT VALID</strong><p>Fictional reference document. No real identification file is attached.</p></div> : <>
      <p className="resident-preview-notice">{document.storageStatus === 'saved' ? 'Private document retrieved for your signed-in account. This preview URL is temporary.' : 'Temporary local preview only. This file has not been saved to a server or verified.'}</p>
      {file.type.startsWith('image/') ? <img className="resident-preview-image" src={url} alt={`Selected ${document.documentType}`}/> : <><div className="resident-pdf-indicator"><FileText size={24}/><span>PDF · {document.fileName}</span></div>{url && <iframe title={`PDF preview: ${document.fileName}`} src={url} sandbox="" className="resident-pdf-preview"/>}<p className="resident-preview-notice">If your browser cannot display the PDF, its file name and type are shown above.</p></>}
    </>}
  </dialog>;
}
export function ResidentDocumentList({ documents = [], filesByDocumentId = {}, declaration, loadDocument = residentService.document }) {
  const [preview, setPreview] = useState(null);
  const [busyId, setBusyId] = useState(null); const [failure, setFailure] = useState('');
  async function openPreview(document) {
    setFailure('');
    let file = filesByDocumentId[document.documentId];
    if (!file && document.storageStatus === 'saved') {
      setBusyId(document.documentId);
      try { const blob = await loadDocument(document.documentId); file = new File([blob], document.fileName, { type: document.mimeType }); }
      catch (error) { setFailure(apiError(error, 'Could not load this document.')); return; }
      finally { setBusyId(null); }
    }
    setPreview({ document, file });
  }
  return <div className="resident-documents"><div className="resident-document-grid">{documents.map(document => <article className="resident-document-card" key={document.documentId}>
    <FileThumbnail file={filesByDocumentId[document.documentId]} name={document.fileName}/><div className="resident-document-copy"><h3>{document.documentType}</h3>{document.idType && <p>{document.idType}</p>}<p className="resident-file-name">{document.fileName}</p><small>{document.uploadedAt ? `Uploaded: ${new Date(document.uploadedAt).toLocaleString('en-PH')}` : 'Selected for this registration'} · {document.storageStatus === 'saved' ? 'Saved privately' : document.storageStatus === 'demo-metadata' ? 'Demo reference' : 'Temporary, not saved'}</small></div>
    <button type="button" className="registration-button outline" disabled={!!busyId} onClick={() => openPreview(document)}><Eye size={16}/>{busyId === document.documentId ? 'Loading…' : 'File preview'}</button>
  </article>)}</div>{!documents.length && <p>No supporting documents selected.</p>}
  {declaration && <p className="resident-declaration-status"><strong>Supporting Document Confirmation Status:</strong> {declaration.confirmed ? 'Confirmed by resident — self-declaration only' : 'Not yet confirmed'}. Document authenticity and information matching have not been automatically verified.</p>}
  {failure && <p className="registration-error" role="alert">{failure}</p>}
  {preview && <DocumentPreview document={preview.document} file={preview.file} onClose={() => setPreview(null)}/>}
  </div>;
}
