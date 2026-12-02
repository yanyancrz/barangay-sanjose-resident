import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, LoaderCircle, MailCheck, RefreshCw } from 'lucide-react';
import { authService } from '../services/authService';
import { apiError } from '../services/api';

export default function SignupEmailOtp({ challenge, email, onChallengeChange, onVerified, onEdit }) {
  const [code, setCode] = useState(''); const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(''); const [failure, setFailure] = useState(''); const [notice, setNotice] = useState('');
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const expiresIn = Math.max(0, Math.ceil((Date.parse(challenge.expiresAt) - now) / 1000));
  const resendIn = Math.max(0, Math.ceil((Date.parse(challenge.resendAvailableAt) - now) / 1000));
  const expired = expiresIn === 0;
  async function verify(event) {
    event.preventDefault(); if (busy) return;
    if (!/^\d{6}$/.test(code)) { setFailure('Enter the 6-digit code from your email.'); return; }
    setBusy('verify'); setFailure(''); setNotice('');
    try { await authService.verifySignup({ verificationId: challenge.verificationId, code }); setCode(''); onVerified(); }
    catch (error) { setFailure(apiError(error)); }
    finally { setBusy(''); }
  }
  async function resend() {
    if (busy || resendIn > 0) return; setBusy('resend'); setFailure(''); setNotice('');
    try { const next = await authService.resendSignup(challenge.verificationId); onChallengeChange(next); setNow(Date.now()); setCode(''); setNotice('A new code has been sent. Use the latest email; your previous code no longer works.'); }
    catch (error) {
      setFailure(apiError(error));
      if (error.response?.data?.retryAfter) onChallengeChange({ ...challenge, resendAvailableAt: new Date(Date.now() + error.response.data.retryAfter * 1000).toISOString() });
    } finally { setBusy(''); }
  }
  async function edit() {
    if (busy) return; setBusy('edit'); setFailure('');
    try { await authService.cancelSignup(challenge.verificationId); onEdit(); }
    catch (error) { setFailure(apiError(error)); }
    finally { setBusy(''); }
  }
  return <><span className="auth-otp-icon"><MailCheck size={31}/></span><span className="auth-eyebrow">STEP 2 OF 2 · EMAIL VERIFICATION</span><h2>Verify your email</h2><p>We sent a 6-digit verification code to <strong className="auth-otp-recipient">{email}</strong>. Check your inbox and spam folder.</p>
    <form className="auth-otp-form" onSubmit={verify} noValidate><div className="auth-field"><label htmlFor="signup-otp">Verification code</label><div className={`auth-input ${failure ? 'invalid' : ''}`}><input id="signup-otp" name="otp" className="auth-otp-input" type="text" inputMode="numeric" autoComplete="one-time-code" autoFocus maxLength={6} pattern="[0-9]{6}" value={code} onChange={e => { setCode(e.target.value.replace(/\D/g, '').slice(0, 6)); setFailure(''); }} aria-invalid={!!failure} aria-describedby="signup-otp-hint signup-otp-error" required/></div><small id="signup-otp-hint">{expired ? 'This code has expired. Request a new code below.' : `Code expires in ${Math.floor(expiresIn / 60)}:${String(expiresIn % 60).padStart(2, '0')}. Do not share it with anyone.`}</small></div>
      {failure && <div id="signup-otp-error" className="auth-error-box" role="alert">{failure}</div>}{notice && <p className="auth-otp-notice" role="status">{notice}</p>}
      <button type="submit" className="auth-submit" disabled={!!busy || expired}>{busy === 'verify' ? <LoaderCircle className="spin" size={18}/> : null}Verify email &amp; create account<ArrowRight size={18}/></button>
    </form><div className="auth-otp-resend"><span>Didn’t receive a code?</span><button type="button" disabled={!!busy || resendIn > 0} onClick={resend}>{busy === 'resend' ? <LoaderCircle size={15} className="spin"/> : <RefreshCw size={15}/>} {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend code'}</button></div><button type="button" className="auth-otp-edit" onClick={edit} disabled={!!busy}><ArrowLeft size={15}/>Change signup details</button><p className="auth-otp-footnote">Your account will only be created after your email is verified. No admin approval is needed.</p></>;
}
