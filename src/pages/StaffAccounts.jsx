import { useEffect, useRef, useState } from 'react';
import { UserPlus, Search, ShieldCheck, X } from 'lucide-react';
import { useApiResource } from '../hooks/useApiResource';
import { api, apiError } from '../services/api';
import { formatDate } from '../components/RequestSummary';
import StaffCredentialsNotice from '../components/StaffCredentialsNotice';

export default function StaffAccounts(){
 const [query,setQuery]=useState(''),[search,setSearch]=useState(''),[page,setPage]=useState(1);
 const resource=useApiResource(`/admin/staff?q=${encodeURIComponent(search)}&page=${page}`);
 const [action,setAction]=useState(null),[values,setValues]=useState({username:'',email:'',password:'',confirm:''}),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
 const editor=useRef(null);
 const [credentials,setCredentials]=useState(null);
 useEffect(()=>{
  if(!action)return;
  const dialog=editor.current,previousFocus=document.activeElement,previousOverflow=document.body.style.overflow;
  dialog.showModal();document.body.style.overflow='hidden';
  dialog.querySelector('input')?.focus({preventScroll:true});
  return()=>{dialog.close();document.body.style.overflow=previousOverflow;if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});};
 },[action]);
 function open(next){setCredentials(null);setAction(next);setValues({username:'',email:'',password:'',confirm:''});setError('');setMessage('');}
 function close(){if(!busy){setAction(null);setValues({username:'',email:'',password:'',confirm:''});setError('');}}
 async function submit(e){e.preventDefault();if(busy)return;setError('');
  if(action.kind!=='access'&&(values.password.length<10||values.password.length>128||values.password!==values.confirm)){setError('Use 10 to 128 characters and make sure both passwords match.');return;}
  setBusy(true);try{
   if(action.kind==='create'){
    await api.post('/admin/staff',{username:values.username.trim(),email:values.email.trim(),password:values.password});
    setCredentials({username:values.username.trim(),email:values.email.trim(),password:values.password});
   }
   else if(action.kind==='password')await api.post(`/admin/staff/${action.account.id}/password`,{password:values.password});
   else await api.post(`/admin/staff/${action.account.id}/access`,{active:!Number(action.account.active)});
   setMessage(action.kind==='create'?'Staff account created. Share the login details privately with the staff member.':action.kind==='password'?'Password reset. The staff member must log in again.':Number(action.account.active)?'Staff access disabled.':'Staff access enabled.');
   setAction(null);setValues({username:'',email:'',password:'',confirm:''});resource.reload();
  }catch(failure){setError(apiError(failure));}finally{setBusy(false);}
 }
 const field=(name,label,type='text')=><div className="field"><label htmlFor={'staff-'+name}>{label}</label><input id={'staff-'+name} type={type} value={values[name]} onChange={e=>setValues(v=>({...v,[name]:e.target.value}))} required disabled={busy} autoComplete={type==='password'?'new-password':'off'} minLength={type==='password'?10:undefined} maxLength={type==='password'?128:name==='username'?32:254} pattern={name==='username'?'[a-zA-Z0-9_]{3,32}':undefined}/></div>;
 return <div className="admin-staff-page"><div className="admin-heading"><div><h1>Manage Staff Accounts</h1><p>Create individual logins for barangay staff. Only administrators can manage these accounts.</p></div><button className="button primary" onClick={()=>open({kind:'create'})}><UserPlus size={18}/>Add staff account</button></div>
  <div className="notice"><ShieldCheck size={21}/><span>Staff can access residents, requests, reports and service settings. They cannot create accounts, change staff access, or manage administrator accounts.</span></div>
  {credentials?<StaffCredentialsNotice credentials={credentials} onDismiss={()=>{setCredentials(null);setMessage('');}}/>:message&&<p className="notice" role="status">{message}</p>}
  {action&&<dialog ref={editor} className="panel staff-account-editor staff-account-modal" aria-modal="true" aria-labelledby="staff-editor-title" onCancel={e=>{e.preventDefault();close();}}><div className="staff-editor-heading"><h2 id="staff-editor-title">{action.kind==='create'?'Add staff account':action.kind==='password'?'Reset staff password':Number(action.account.active)?'Disable staff access?':'Enable staff access?'}</h2><button className="button secondary" aria-label="Close account form" disabled={busy} onClick={close}><X size={18}/></button></div><form onSubmit={submit} aria-busy={busy}>
   {action.account&&<p><strong>{action.account.username}</strong> ({action.account.email})</p>}
   {action.kind==='create'&&<>{field('username','Username')}<small>Use 3 to 32 letters, numbers or underscores.</small>{field('email','Email address','email')}</>}
   {action.kind!=='access'?<>{field('password','New password','password')}<small>Use 10 to 128 characters. Share this password privately.</small>{field('confirm','Confirm password','password')}<p className="muted">{action.kind==='create'?'After creation, use Copy credentials in the success notice to share the login details privately.':'Passwords are not emailed or displayed after saving.'}</p></>:<p>{Number(action.account.active)?'This staff member will lose dashboard access and their active sessions will be revoked. Their previous request actions will stay in the history.':'This staff member can log in again using their existing password.'}</p>}
   {error&&<p className="error" role="alert">{error}</p>}<div className="staff-form-actions"><button className="button secondary" type="button" disabled={busy} onClick={close}>Cancel</button><button className="button primary" disabled={busy}>{busy?'Saving...':action.kind==='create'?'Create staff account':action.kind==='password'?'Reset password':'Confirm access change'}</button></div>
  </form></dialog>}
  <section className="panel"><form className="staff-search" onSubmit={e=>{e.preventDefault();setSearch(query);setPage(1);}}><label className="search"><Search size={19}/><input aria-label="Search staff by username or email" placeholder="Search username or email" value={query} onChange={e=>setQuery(e.target.value)}/></label><button className="button secondary">Search</button></form>
   {resource.loading?<p role="status">Loading staff accounts...</p>:resource.error?<div role="alert"><p className="error">{resource.error}</p><button className="button secondary" onClick={resource.reload}>Try again</button></div>:<><div className="table-scroll"><table><thead><tr><th>Staff account</th><th>Created</th><th>Access</th><th>Actions</th></tr></thead><tbody>{resource.data?.items.map(item=><tr key={item.id}><td><strong>{item.username}</strong><br/>{item.email}</td><td>{formatDate(item.createdAt)}</td><td><span className={`badge ${Number(item.active)?'completed':'rejected'}`}>{Number(item.active)?'Active':'Disabled'}</span></td><td><div className="staff-row-actions"><button className="button secondary" disabled={!!action} onClick={()=>open({kind:'password',account:item})}>Reset password</button><button className="button secondary" disabled={!!action} onClick={()=>open({kind:'access',account:item})}>{Number(item.active)?'Disable':'Enable'}</button></div></td></tr>)}</tbody></table></div>{!resource.data?.items.length&&<p>No staff accounts found. Use Add staff account to create one.</p>}<div className="staff-pagination"><button className="button secondary" disabled={page===1||!!action} onClick={()=>setPage(p=>p-1)}>Previous</button><span>Page {page} · {resource.data?.total||0} staff accounts</span><button className="button secondary" disabled={page*20>=Number(resource.data?.total)||!!action} onClick={()=>setPage(p=>p+1)}>Next</button></div></>}
  </section>
 </div>;
}
