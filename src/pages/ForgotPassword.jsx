import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, MailCheck, RefreshCw } from 'lucide-react';
import { AuthLayout } from './AuthPages';
import { authService } from '../services/authService';
import { apiError } from '../services/api';
import { isMobileDevice } from '../utils/deviceAccess';
import '../recovery.css';

export default function ForgotPassword(){
  const loginPath = import.meta.env.DEV || isMobileDevice() ? '/login' : '/admin/login';
  const [step,setStep]=useState('email'),[email,setEmail]=useState(''),[challenge,setChallenge]=useState(null),[code,setCode]=useState(''),[grant,setGrant]=useState(null);
  const [password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[visible,setVisible]=useState(false),[busy,setBusy]=useState(''),[failure,setFailure]=useState(''),[notice,setNotice]=useState(''),[now,setNow]=useState(Date.now());
  useEffect(()=>{if(!challenge)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[challenge]);
  const resendIn=challenge?Math.max(0,Math.ceil((Date.parse(challenge.resendAvailableAt)-now)/1000)):0;
  const expiresIn=challenge?Math.max(0,Math.ceil((Date.parse(challenge.expiresAt)-now)/1000)):0;
  const grantExpired=grant&&Date.parse(grant.expiresAt)<=now;
  const startOver=()=>{setStep('email');setChallenge(null);setGrant(null);setCode('');setPassword('');setConfirmation('');setFailure('');setNotice('');};
  async function submit(event){
    event.preventDefault();if(busy)return;setFailure('');setNotice('');
    if(step==='email'&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())){setFailure('Enter a valid email address.');return;}
    if(step==='verify'&&!/^\d{6}$/.test(code)){setFailure('Enter the six-digit code from your email.');return;}
    if(step==='password'){
      if(grantExpired){setFailure('Your reset session has expired. Start again to request another code.');return;}
      if(password.length<10||password.length>128){setFailure('Use a password with 10–128 characters.');return;}
      if(password!==confirmation){setFailure('Your new passwords do not match.');return;}
    }
    setBusy('submit');
    try{
      if(step==='email'){const next=await authService.requestPasswordReset(email.trim());setChallenge(next);setNow(Date.now());setStep('verify');setNotice(next.message);}
      else if(step==='verify'){setGrant(await authService.verifyPasswordReset(challenge.verificationId,code));setCode('');setNow(Date.now());setStep('password');}
      else{await authService.completePasswordReset(challenge.verificationId,grant.resetToken,password);setPassword('');setConfirmation('');setGrant(null);setChallenge(null);setStep('success');}
    }catch(error){setFailure(apiError(error));}
    finally{setBusy('');}
  }
  async function resend(){
    if(busy||resendIn>0)return;setBusy('resend');setFailure('');setNotice('');
    try{const next=await authService.resendPasswordReset(challenge.verificationId);setChallenge(next);setCode('');setNow(Date.now());setNotice(next.message+' Use the latest code.');}
    catch(error){setFailure(apiError(error));if(error.response?.data?.retryAfter)setChallenge(previous=>({...previous,resendAvailableAt:new Date(Date.now()+error.response.data.retryAfter*1000).toISOString()}));}
    finally{setBusy('');}
  }
  if(step==='success')return <AuthLayout stage="recovery-success"><span className="auth-success-icon"><CheckCircle2 size={35}/></span><span className="auth-eyebrow">ACCOUNT RECOVERY</span><h2>Password reset!</h2><p>Your new password is ready. Log in again to access your account. Previous sessions can no longer be used.</p><Link className="auth-submit" to={loginPath}>Back to login<ArrowRight size={18}/></Link></AuthLayout>;
  const stageIndex=['email','verify','password'].indexOf(step);
  return <AuthLayout stage={`recovery-${step}`}>
    <Link className="recovery-back" to={loginPath}><ArrowLeft size={15}/>Back to login</Link>
    <ol className="recovery-steps" aria-label="Password recovery progress">{['Email','Verify','New password'].map((label,index)=><li key={label} className={index<=stageIndex?'active':''} aria-current={index===stageIndex?'step':undefined}><span>{index<stageIndex?<CheckCircle2 size={15}/>:index+1}</span>{label}</li>)}</ol>
    <span className="auth-otp-icon">{step==='email'?<LockKeyhole size={29}/>:step==='verify'?<MailCheck size={29}/>:<CheckCircle2 size={29}/>}</span>
    <span className="auth-eyebrow">LET’S GET YOU BACK IN</span><h2>{step==='email'?'Forgot password?':step==='verify'?'Check your email':'Set a new password'}</h2>
    <p>{step==='email'?'Enter the email linked to your KABARANGAY account. We’ll send a code before you can change your password.':step==='verify'?<>If your email is registered, check <strong className="auth-otp-recipient">{email}</strong> for a six-digit code. Check your spam folder too.</>:'Choose a password you haven’t used before. Your email code has been verified.'}</p>
    <form className={step==='verify'?'auth-otp-form':''} noValidate onSubmit={submit} aria-busy={!!busy}>
      {step==='email'&&<div className="auth-field"><label htmlFor="recovery-email">Email address</label><div className="auth-input"><Mail size={19}/><input id="recovery-email" name="email" type="email" value={email} onChange={e=>setEmail(e.target.value)} disabled={!!busy} maxLength={254} autoComplete="email" placeholder="you@example.com" required/></div></div>}
      {step==='verify'&&<div className="auth-field"><label htmlFor="recovery-code">Verification code</label><div className="auth-input"><input id="recovery-code" name="otp" className="auth-otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))} maxLength={6} disabled={!!busy} aria-describedby="recovery-code-hint" required/></div><small id="recovery-code-hint">{expiresIn>0?`Expires in ${Math.floor(expiresIn/60)}:${String(expiresIn%60).padStart(2,'0')}. Do not share your code.`:'Your code has expired. Request another code below.'}</small></div>}
      {step==='password'&&<>{[['recovery-password','New password',password,setPassword],['recovery-confirm','Confirm new password',confirmation,setConfirmation]].map(([id,label,value,setter])=><div className="auth-field" key={id}><label htmlFor={id}>{label}</label><div className="auth-input"><LockKeyhole size={19}/><input id={id} name={id} type={visible?'text':'password'} value={value} onChange={e=>setter(e.target.value)} autoComplete="new-password" minLength={10} maxLength={128} disabled={!!busy} required/></div></div>)}<button className="recovery-visibility" type="button" disabled={!!busy} onClick={()=>setVisible(value=>!value)}>{visible?<EyeOff size={16}/>:<Eye size={16}/>} {visible?'Hide passwords':'Show passwords'}</button><p className="recovery-hint">{grantExpired?'This reset session has expired. Start again below.':'Use 10–128 characters. Finish within five minutes of verifying your code.'}</p></>}
      {notice&&<p className="auth-otp-notice" role="status">{notice}</p>}{failure&&<p className="auth-error-box" role="alert">{failure}</p>}
      <button className="auth-submit" disabled={!!busy||(step==='verify'&&expiresIn===0)||(step==='password'&&grantExpired)}>{busy==='submit'?<LoaderCircle size={18} className="spin"/>:<ArrowRight size={18}/>} {busy==='submit'?(step==='email'?'Requesting code…':step==='verify'?'Verifying…':'Saving password…'):(step==='email'?'Send reset code':step==='verify'?'Verify code':'Reset password')}</button>
    </form>
    {step==='verify'&&<div className="auth-otp-resend"><span>Need another code?</span><button type="button" disabled={!!busy||resendIn>0} onClick={resend}>{busy==='resend'?<LoaderCircle size={15} className="spin"/>:<RefreshCw size={15}/>} {resendIn>0?`Resend in ${resendIn}s`:'Resend code'}</button></div>}
    {step!=='email'&&<button className="auth-otp-edit" type="button" disabled={!!busy} onClick={startOver}><ArrowLeft size={15}/>Start again with your email</button>}
    <p className="auth-otp-footnote">Only use codes you requested. Refreshing this page starts recovery again.</p>
  </AuthLayout>;
}
