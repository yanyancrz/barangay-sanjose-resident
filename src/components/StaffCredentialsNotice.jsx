import { useEffect, useRef, useState } from 'react';
import { Check, CheckCircle2, Copy, X } from 'lucide-react';

export default function StaffCredentialsNotice({credentials,onDismiss}){
 const [copied,setCopied]=useState(false),[manual,setManual]=useState(false),[copying,setCopying]=useState(false);
 const fallback=useRef(null);
 const text=`KABARANGAY Staff Account\nLogin: ${window.location.origin}/admin/login\nUsername: ${credentials.username}\nEmail: ${credentials.email}\nPassword: ${credentials.password}`;
 useEffect(()=>{if(manual){fallback.current?.focus();fallback.current?.select();}},[manual]);
 async function copy(){
  if(copying)return;setCopying(true);setCopied(false);
  try{if(!navigator.clipboard?.writeText)throw new Error('Clipboard unavailable');await navigator.clipboard.writeText(text);setCopied(true);setManual(false);}
  catch{setManual(true);}finally{setCopying(false);}
 }
 return <section className="staff-credentials-notice" aria-labelledby="staff-created-title">
  <CheckCircle2 size={26} aria-hidden="true"/>
  <div className="staff-credentials-content"><h2 id="staff-created-title" role="status">Staff account created!</h2><p>Copy the login details and share them privately with the staff member.</p><p><strong>Username:</strong> {credentials.username}<br/><strong>Email:</strong> {credentials.email}</p><small>The password is available to copy only while this notice is open. Closing this notice, opening another account form, leaving this page or refreshing removes this temporary copy.</small>
   <div className="staff-credentials-actions"><button className="button primary" type="button" disabled={copying} onClick={copy}>{copied?<Check size={18}/>:<Copy size={18}/>} {copying?'Copying...':copied?'Copied!':'Copy credentials'}</button><span role="status" aria-live="polite">{copied?'Login details copied to clipboard.':''}</span></div>
   {manual&&<div className="staff-credentials-fallback"><label htmlFor="staff-credentials-copy">Clipboard access is unavailable. Select and copy these details manually.</label><textarea id="staff-credentials-copy" ref={fallback} readOnly value={text} rows={6} spellCheck={false}/></div>}
  </div>
  <button className="button secondary staff-credentials-dismiss" type="button" aria-label="Dismiss credentials notice" onClick={onDismiss}><X size={19}/></button>
 </section>;
}
