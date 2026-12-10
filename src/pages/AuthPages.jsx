import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ArrowRight, Building2, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail, UserRound, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';
import { apiError } from '../services/api';
import logo from '../assets/barangay-san-jose.png';
import SignupEmailOtp from '../components/SignupEmailOtp';
import SignupHelpChat from '../components/SignupHelpChat';
import { isWorkspaceAccount } from '../utils/deviceAccess';
import '../auth.css';
import '../recovery.css';

export function AuthLayout({ children, stage = 'form' }) {
  const { pathname } = useLocation();
  const isSignup = pathname === '/signup';
  const residentAccess = pathname !== '/admin/login';
  return <div className={`auth-shell ${residentAccess ? 'resident-auth' : ''}`}><aside className="auth-story"><Link to="/login" className="auth-brand"><img src={logo} alt="Barangay San Jose logo" width="58" height="58"/><span>KABARANGAY<small>BARANGAY SAN JOSE</small></span></Link><div className="auth-story-copy"><span className="auth-eyebrow">YOUR BARANGAY, WITHIN REACH</span><h1>Less waiting.<br/>More time for<br/>what matters.</h1><p>Your barangay services, a little closer to home. Request documents and keep track of them in one place.</p><div className="auth-story-features"><span><CheckCircle2 size={19}/>One account for your barangay services</span><span><CheckCircle2 size={19}/>Simple document request forms</span><span><CheckCircle2 size={19}/>Your resident profile, ready when you need it</span></div></div><div className="auth-story-footer"><Building2 size={20}/><span>Barangay San Jose, Rodriguez, Rizal<small>Serbisyong Makatao, Barangay na Makabago!</small></span></div><div className="auth-decoration" aria-hidden="true"/></aside><main className="auth-main" tabIndex={0} aria-label="Login and account registration"><div className="auth-mobile-header"><Link to="/login" className="auth-mobile-brand"><span className="auth-mobile-logo"><img src={logo} alt="Barangay San Jose logo" width="44" height="44"/></span><span>KABARANGAY<small>BARANGAY SAN JOSE</small></span></Link><div className="auth-mobile-welcome"><span className="auth-mobile-kicker"><span/>YOUR COMMUNITY, CONNECTED</span><h1>Your barangay.<br/><span>Just a tap away.</span></h1><p>Documents, requests, and updates.<br/>All in one familiar place.</p></div><div className="auth-mobile-orbit" aria-hidden="true"/></div><section className="auth-card" key={stage}>{residentAccess && stage === 'form' && <nav className="auth-mobile-tabs" aria-label="Account access"><Link to="/login" className={!isSignup ? 'active' : ''} aria-current={!isSignup ? 'page' : undefined}>Log in</Link><Link to="/signup" className={isSignup ? 'active' : ''} aria-current={isSignup ? 'page' : undefined}>Sign up</Link></nav>}{children}</section><p className="auth-footer">Barangay San Jose Document Request Portal</p></main></div>;
}
export default function AuthPage({ signup = false, admin = false }) {
  const { state: navigationState } = useLocation();
  const [values, setValues] = useState({ username: '', email: '', password: '', login: '' });
  const [visible, setVisible] = useState(false); const [errors, setErrors] = useState({}); const [busy, setBusy] = useState(false); const [failure, setFailure] = useState(''); const [created, setCreated] = useState(false);
  const [challenge, setChallenge] = useState(null);
  const { login, connectionError } = useAuth(); const navigate = useNavigate();
  const change = event => { setValues(previous => ({ ...previous, [event.target.name]: event.target.value })); setErrors(previous => ({ ...previous, [event.target.name]: '' })); setFailure(''); };
  async function submit(event) {
    event.preventDefault(); if (busy) return;
    const issues = {};
    if (signup) {
      if (!/^[a-zA-Z0-9_]{3,32}$/.test(values.username)) issues.username = 'Use 3–32 letters, numbers, or underscores.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) issues.email = 'Enter a valid email address.';
      if (values.password.length < 10 || values.password.length > 128) issues.password = 'Use a password with 10–128 characters.';
    } else {
      if (!values.login.trim()) issues.login = 'Enter your username or email address.';
      if (!values.password) issues.password = 'Enter your password.';
    }
    setErrors(issues); if (Object.keys(issues).length) return; setBusy(true); setFailure('');
    try {
      if (signup) { const next = await authService.signup({ username: values.username, email: values.email.trim(), password: values.password }); setValues(previous => ({ ...previous, password: '' })); setChallenge(next); }
      else { const session = await login({ login: values.login.trim(), password: values.password }); setValues(previous => ({ ...previous, password: '' })); navigate(isWorkspaceAccount(session.account) ? '/admin' : session.profileComplete ? '/' : '/setup-profile', { replace: true }); }
    } catch (error) {
      if (error.cause === 'DEVICE_ACCESS_RESTRICTED') {
        setValues(previous => ({ ...previous, password: '' }));
        setFailure(error.message);
      } else setFailure(apiError(error));
    }
    finally { setBusy(false); }
  }
  if (created) return <AuthLayout stage="success"><span className="auth-success-icon"><CheckCircle2 size={37}/></span><span className="auth-eyebrow">EMAIL VERIFIED</span><h2>Account created!</h2><p>Your email is verified and your account is ready. Log in next to set up your resident profile and supporting documents.</p><Link className="auth-submit" to="/login">Go to Login<ArrowRight size={18}/></Link></AuthLayout>;
  if (challenge) return <AuthLayout stage="verification"><SignupEmailOtp challenge={challenge} email={values.email.trim()} onChallengeChange={setChallenge} onVerified={() => { setChallenge(null); setCreated(true); }} onEdit={() => { setChallenge(null); setFailure(''); setErrors({}); }}/><SignupHelpChat verifying/></AuthLayout>;
  const field = (name, label, Icon, type = 'text', hint) => <div className="auth-field"><label htmlFor={`auth-${name}`}>{label}</label><div className={`auth-input ${errors[name] ? 'invalid' : ''}`}><Icon size={19} aria-hidden="true"/><input id={`auth-${name}`} name={name} type={name === 'password' ? visible ? 'text' : 'password' : type} value={values[name]} placeholder={name === 'login' ? 'Enter username or email' : name === 'username' ? 'Choose a username' : name === 'email' ? 'you@example.com' : signup ? 'Create a password' : 'Enter your password'} onChange={change} disabled={busy} autoComplete={name === 'password' ? signup ? 'new-password' : 'current-password' : name === 'email' ? 'email' : 'username'} maxLength={name === 'password' ? 128 : name === 'username' ? 32 : 254} required aria-invalid={!!errors[name]} aria-describedby={`auth-${name}-hint`}/>{name === 'password' && <button type="button" disabled={busy} onClick={() => setVisible(previous => !previous)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button>}</div><small id={`auth-${name}-hint`} className={errors[name] ? 'auth-error' : ''}>{errors[name] || hint}</small></div>;
  return <AuthLayout><span className="auth-eyebrow">{signup ? 'JOIN YOUR COMMUNITY' : admin ? 'BARANGAY ADMINISTRATION' : 'WELCOME TO KABARANGAY'}</span><h2>{signup ? 'Create your account' : admin ? 'Staff login' : 'Magandang araw!'}</h2><p>{signup ? 'Start with your account details. You’ll complete your resident profile after logging in.' : 'Log in to access your barangay services.'}</p>{navigationState?.passwordUpdated && <p className="auth-otp-notice" role="status">Your password has been updated. Please log in with your new password.</p>}<form onSubmit={submit} noValidate aria-busy={busy}>
    {signup ? <>{field('username', 'Username', UserRound, 'text', '3–32 letters, numbers, or underscores.')}{field('email', 'Email Address', Mail, 'email', 'We’ll send a verification code to this email.')}</> : field('login', 'Username or Email', UserRound)}
    {field('password', 'Password', LockKeyhole, 'password', signup ? 'Use at least 10 characters. Avoid reusing an existing password.' : '')}
    {!signup && <div className="auth-forgot-row"><Link to="/forgot-password">Forgot password?</Link></div>}
    {failure && <div className="auth-error-box" role="alert">{failure}</div>}{connectionError && !failure && <p className="auth-connection-note">The server is not reachable yet. Make sure the backend and XAMPP MySQL are running.</p>}
    <button className="auth-submit" disabled={busy} aria-busy={busy}>{busy ? <LoaderCircle size={18} className="spin" aria-hidden="true"/> : null}<span>{busy ? signup ? 'Sending code…' : 'Logging in…' : signup ? 'Send verification code' : 'Log in'}</span>{!busy && <ArrowRight size={18}/>}</button>
  </form>{signup && <SignupHelpChat/>}{!admin && <p className="auth-switch">{signup ? 'Already have an account?' : 'New to KABARANGAY?'} <Link to={signup ? '/login' : '/signup'}>{signup ? 'Log in' : 'Create an account'}</Link></p>}<div className="auth-privacy"><LockKeyhole size={15}/><span>Your account is private. Complete your profile after login—no admin approval needed.</span></div></AuthLayout>;
}
