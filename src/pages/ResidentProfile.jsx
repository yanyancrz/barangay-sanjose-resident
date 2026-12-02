import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Camera, CheckCircle2, ChevronRight, ContactRound, Eye, EyeOff, LoaderCircle, LockKeyhole, Pencil, Save, Trash2, UserRound, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ResidentDetailsPanel from '../components/ResidentDetailsPanel';
import { LogoutLabel } from '../components/AuthActivity';
import { personalFields, addressFields, matchingDeclaration } from '../data/registrationConfig';
import { fullResidentName, validateRegistrationStep } from '../utils/registration';
import { residentService } from '../services/residentService';
import { apiError } from '../services/api';
import '../profile.css';

export default function ResidentProfile(){
  const {profile,logout,isLoggingOut}=useAuth();const navigate=useNavigate();
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [failure,setFailure]=useState(''),[notice,setNotice]=useState('');
  const dialog = useRef(null);

  useEffect(() => {
    if (modal && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [modal]);

  function openModal(section) {
    setNotice('');
    setModal(section);
  }

  function closeModal() {
    dialog.current?.close();
    setModal(null);
  }

  function saveComplete(message) {
    closeModal();
    setNotice(message);
  }

  return <div className="resident-profile-page"><div className="page-heading"><div><span className="eyebrow">YOUR RESIDENT ACCOUNT</span><h1>My profile</h1><p>Manage your resident information and account settings.</p></div></div>
    {notice&&<p className="profile-saved" role="status"><CheckCircle2 size={18}/>{notice}</p>}
    <ResidentPhotoEditor profile={profile}/>
    <div className="panel profile-panel">
      <ResidentDetailsPanel resident={profile} heading={<span className="profile-information-title"><span className="profile-action-icon"><ContactRound size={19} aria-hidden="true"/></span>My Information</span>} showDocumentConfirmation={false}/>
    </div>
    <div className="profile-management-actions">
      <button type="button" className="button primary profile-edit-button" aria-haspopup="dialog" onClick={() => openModal('edit')}>
        <span className="profile-action-icon"><Pencil size={18} aria-hidden="true"/></span>
        <span>Edit Profile</span>
        <ChevronRight className="profile-action-chevron" size={19} aria-hidden="true"/>
      </button>
      <button type="button" className="button secondary profile-account-button" aria-haspopup="dialog" onClick={() => openModal('account')}>
        <span className="profile-action-icon"><LockKeyhole size={18} aria-hidden="true"/></span>
        <span>Account Management</span>
        <ChevronRight className="profile-action-chevron" size={19} aria-hidden="true"/>
      </button>
    </div>
    {modal && <dialog ref={dialog} className="profile-settings-dialog" aria-labelledby="profile-dialog-title" onCancel={event => {
      event.preventDefault();
      if (!busy) closeModal();
    }}>
      {modal === 'edit'
        ? <EditProfile profile={profile} busy={busy} setBusy={setBusy} onCancel={closeModal} onSaved={() => saveComplete('Your resident profile has been updated.')}/>
        : <AccountManagement busy={busy} setBusy={setBusy} onCancel={closeModal} onSaved={() => saveComplete('Your account username has been updated.')}/>}
    </dialog>}
    <div className="profile-session-actions"><button type="button" className="button secondary profile-logout" disabled={isLoggingOut} aria-busy={isLoggingOut} onClick={async()=>{setFailure('');try{await logout();navigate('/login',{replace:true});}catch(error){setFailure(apiError(error));}}}><LogoutLabel/></button></div>{failure&&<p className="error" role="alert">{failure}</p>}
  </div>;
}

function ResidentPhotoEditor({profile}){
  const {refresh}=useAuth();const input=useRef(null);const [file,setFile]=useState(null),[preview,setPreview]=useState(''),[busy,setBusy]=useState(false),[failure,setFailure]=useState(''),[notice,setNotice]=useState('');
  useEffect(()=>{if(!file){setPreview('');return;}const url=URL.createObjectURL(file);setPreview(url);return()=>URL.revokeObjectURL(url);},[file]);
  const savedPhoto=profile.photoUrl?`${profile.photoUrl}?v=${encodeURIComponent(profile.profileVersion)}`:'';
  function selectPhoto(event){const selected=event.target.files?.[0];event.target.value='';setFailure('');setNotice('');if(!selected)return;if(!['image/jpeg','image/png'].includes(selected.type)){setFailure('Choose a JPG, JPEG, or PNG image.');return;}if(selected.size>5*1024*1024){setFailure('The photo must be 5 MB or smaller.');return;}setFile(selected);}
  async function savePhoto(){if(!file||busy)return;setBusy(true);setFailure('');setNotice('');try{await residentService.updatePhoto(file,profile.profileVersion);setFile(null);await refresh();setNotice('Your formal profile photo has been saved.');}catch(error){setFailure(apiError(error));}finally{setBusy(false);}}
  async function removePhoto(){if(busy||!profile.photoUrl)return;setBusy(true);setFailure('');setNotice('');try{await residentService.removePhoto(profile.profileVersion);await refresh();setFile(null);setNotice('Your profile photo has been removed.');}catch(error){setFailure(apiError(error));}finally{setBusy(false);}}
  return <section className="resident-photo-editor" aria-labelledby="resident-photo-title">
    <div className="resident-profile-banner" aria-hidden="true"/>
    <div className="resident-photo-copy">
      <div className="resident-photo-frame">
        {preview || savedPhoto
          ? <img src={preview || savedPhoto} alt={preview ? 'Preview of your selected formal profile photo' : 'Your formal profile photo'}/>
          : <UserRound size={43} strokeWidth={1.6} aria-hidden="true"/>}
      </div>
      <h2 id="resident-photo-title">{fullResidentName(profile)}</h2>
      <p id="resident-photo-hint">Use a recent, clear, front-facing photo with a plain background and neat attire. JPG or PNG, up to 5 MB.</p>
      <div className="resident-photo-actions">
        <input ref={input} type="file" accept="image/jpeg,image/png" onChange={selectPhoto} aria-label="Choose a formal profile photo" aria-describedby="resident-photo-hint" tabIndex={-1}/>
        <button type="button" className="button secondary" onClick={() => input.current?.click()} disabled={busy}><Camera size={16}/>{profile.photoUrl ? 'Change photo' : 'Choose photo'}</button>
        {file && <button type="button" className="button primary" onClick={savePhoto} disabled={busy}>{busy ? <LoaderCircle size={16} className="spin"/> : <Camera size={16}/>}Upload photo</button>}
        {profile.photoUrl && !file && <button type="button" className="button secondary" onClick={removePhoto} disabled={busy}><Trash2 size={15}/>Remove</button>}
      </div>
      {failure && <p role="alert" className="error">{failure}</p>}
      {notice && <p role="status" className="photo-upload-status">{notice}</p>}
    </div>
  </section>;
}

function ProfileDialogHeading({ icon: Icon, title, description, busy, onCancel }) {
  return <div className="profile-section-heading">
    <span className="profile-section-icon"><Icon size={21} aria-hidden="true"/></span>
    <div className="profile-dialog-heading-copy">
      <h2 id="profile-dialog-title">{title}</h2>
      <p>{description}</p>
    </div>
    <button type="button" className="profile-dialog-close" aria-label="Close dialog" disabled={busy} onClick={onCancel}>
      <X size={21} aria-hidden="true"/>
    </button>
  </div>;
}

function EditProfile({profile,busy,setBusy,onCancel,onSaved}){
  const {refresh}=useAuth();const [values,setValues]=useState(()=>({...profile,address:{...profile.address}}));
  const [confirmed,setConfirmed]=useState(false),[errors,setErrors]=useState({}),[failure,setFailure]=useState('');
  function change(id,value,address){setValues(previous=>address?{...previous,address:{...previous.address,[id]:value}}:{...previous,[id]:value});setConfirmed(false);setErrors(previous=>({...previous,[id]:''}));}
  function field(field,address=false){const value=(address?values.address:values)[field.id]??'';const id=`edit-${field.id}`;const props={id,name:field.id,value,disabled:busy,readOnly:field.readOnly,required:!field.optional,onChange:e=>change(field.id,e.target.value,address),'aria-invalid':!!errors[field.id],'aria-describedby':`${id}-hint`,maxLength:field.id==='suffix'?30:160,autoComplete:field.autoComplete};return <div className="field" key={id}><label htmlFor={id}>{field.label}{!field.optional&&!field.readOnly&&<span className="required"> *</span>}</label>{field.options?<select {...props}><option value="">Select an option</option>{field.options.map(option=><option key={option}>{option}</option>)}</select>:<input {...props} type={field.type||'text'} max={field.type==='date'?new Date().toLocaleDateString('en-CA'):undefined}/>}<small id={`${id}-hint`} className={errors[field.id]?'error':''}>{errors[field.id]||field.helper||(field.readOnly?'This portal serves Barangay San Jose, Rodriguez, Rizal.':'')}</small></div>;}
  return <form className="panel profile-settings-form" noValidate aria-busy={busy} onSubmit={async e=>{e.preventDefault();if(busy)return;const issues={...validateRegistrationStep(0,values),...validateRegistrationStep(1,values)};if(!confirmed)issues.confirmed='Confirm that your updated information matches your supporting documents.';setErrors(issues);if(Object.keys(issues).length){setTimeout(()=>document.querySelector('.profile-settings-form [aria-invalid=true]')?.focus(),0);return;}setBusy(true);setFailure('');try{await residentService.updateProfile({...values,confirmed},profile.profileVersion);await refresh();onSaved();}catch(error){setFailure(apiError(error));}finally{setBusy(false);}}}>
    <ProfileDialogHeading icon={Pencil} title="Edit resident profile" description="Keep your details accurate for future document requests." busy={busy} onCancel={onCancel}/>
    <h3>Personal information</h3><div className="form-grid">{personalFields.filter(field=>field.id!=='email').map(f=>field(f))}</div>
    <h3>Residential address</h3><div className="form-grid">{addressFields.map(f=>field(f,true))}</div>
    <div className="notice profile-document-note">Your current supporting documents will stay attached. Make sure your updated details still match them. For a replacement document, contact the barangay. Previously submitted requests keep their original information.</div>
    <label className="check consent"><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)} aria-invalid={!!errors.confirmed}/>{matchingDeclaration}</label>{errors.confirmed&&<p className="error">{errors.confirmed}</p>}
    {failure&&<p className="error" role="alert">{failure}</p>}<div className="profile-form-actions"><button type="button" className="button secondary" disabled={busy} onClick={onCancel}>Cancel</button><button className="button primary" disabled={busy}>{busy?<LoaderCircle size={17} className="spin"/>:<Save size={17}/>} {busy?'Saving…':'Save changes'}</button></div>
  </form>;
}

function AccountManagement({busy,setBusy,onCancel,onSaved}){
  const {account,refresh}=useAuth();const navigate=useNavigate();
  const [values,setValues]=useState({username:account.username,currentPassword:'',newPassword:'',confirmPassword:''}),[visible,setVisible]=useState(false),[failure,setFailure]=useState('');
  const change=e=>setValues(previous=>({...previous,[e.target.name]:e.target.value}));
  const passwordField=(name,label,optional=false)=><div className="field"><label htmlFor={`account-${name}`}>{label}{optional&&<span className="optional"> (optional)</span>}</label><div className="profile-password"><input id={`account-${name}`} name={name} type={visible?'text':'password'} value={values[name]} onChange={change} disabled={busy} maxLength={128} required={!optional} autoComplete={name==='currentPassword'?'current-password':'new-password'}/></div></div>;
  return <form className="panel profile-settings-form" aria-busy={busy} onSubmit={async e=>{e.preventDefault();if(busy)return;setFailure('');if(values.newPassword!==values.confirmPassword){setFailure('Your new passwords do not match.');return;}if(values.newPassword&&values.newPassword.length<10){setFailure('Use at least 10 characters for your new password.');return;}setBusy(true);try{const result=await residentService.updateAccount({username:values.username,currentPassword:values.currentPassword,newPassword:values.newPassword});setValues(previous=>({...previous,currentPassword:'',newPassword:'',confirmPassword:''}));await refresh();if(result.passwordChanged)navigate('/login',{replace:true,state:{passwordUpdated:true}});else onSaved();}catch(error){setFailure(apiError(error));setValues(previous=>({...previous,currentPassword:'',newPassword:'',confirmPassword:''}));}finally{setBusy(false);}}}>
    <ProfileDialogHeading icon={LockKeyhole} title="Account management" description="Update your sign-in details." busy={busy} onCancel={onCancel}/>
    <div className="form-grid"><div className="field"><label htmlFor="account-username">Username</label><input id="account-username" name="username" value={values.username} onChange={change} disabled={busy} required minLength={3} maxLength={32} pattern="[a-zA-Z0-9_]{3,32}" autoComplete="username"/><small>3–32 letters, numbers, or underscores.</small></div><div className="field"><label htmlFor="account-email">Verified email address</label><input id="account-email" type="email" value={account.email} readOnly/><small>Contact barangay staff if you need to change your verified email.</small></div></div>
    <h3>Change password</h3><p className="muted">Leave the new password fields blank to keep your current password.</p><div className="form-grid">{passwordField('newPassword','New password',true)}{passwordField('confirmPassword','Confirm new password',true)}</div><p className="muted">Use 10–128 characters. Changing your password ends existing sessions; log in again afterward.</p>
    <h3>Confirm your changes</h3>{passwordField('currentPassword','Current password')}
    <button type="button" className="profile-show-password" onClick={()=>setVisible(value=>!value)} disabled={busy}>{visible?<EyeOff size={16}/>:<Eye size={16}/>} {visible?'Hide passwords':'Show passwords'}</button>
    {failure&&<p className="error" role="alert">{failure}</p>}<div className="profile-form-actions"><button type="button" className="button secondary" disabled={busy} onClick={onCancel}>Cancel</button><button className="button primary" disabled={busy}>{busy?<LoaderCircle size={17} className="spin"/>:<Save size={17}/>} {busy?'Saving…':'Save account changes'}</button></div>
  </form>;
}
