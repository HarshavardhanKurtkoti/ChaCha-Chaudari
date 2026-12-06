import { useState, useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, Mail, User, Waves, Sparkles, ShieldCheck } from 'lucide-react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import { useAuth, authRequest } from '../context/AuthContext';
import PropTypes from 'prop-types';
import './AccountExperience.css';

export default function AuthPage({ signup = false }) {
  const { login, isAuthenticated, loading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = location.state?.from === '/chat' ? '/chat' : '/account';
  const [fields, setFields] = useState({ name: '', email: '', password: '' });
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => { setError(''); setFields(prev => ({ ...prev, password: '' })); }, [signup]);
  const change = e => setFields(prev => ({ ...prev, [e.target.name]: e.target.value }));
  async function authenticate(path, data) {
    setBusy(true); setError('');
    try {
      const result = await authRequest(path, data);
      if (!result.token) throw new Error('No session received. Please try again.');
      login(result.token, result);
      navigate(from, { replace: true, state: { initialPrompt: location.state?.initialPrompt } });
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  if (!loading && isAuthenticated()) return <Navigate replace to={from} state={{ initialPrompt: location.state?.initialPrompt }} />;
  return <main className="account-experience auth-experience">
    <header className="auth-top"><Link to="/" className="auth-brand"><img src="/assets/images/chacha-chaudhary.png" alt=""/> SmartGanga<span>.</span></Link><Link to="/" className="quiet-link"><ArrowLeft size={16}/> Back to exploration</Link></header>
    <div className="auth-layout">
      <aside className="auth-story"><div className="auth-art" aria-hidden="true"><div className="auth-ripple ripple-a"/><div className="auth-ripple ripple-b"/><div className="auth-ripple ripple-c"/><div className="auth-emblem"><Waves size={68} strokeWidth={1}/></div><div className="auth-orbit"/></div><div className="auth-story-copy"><span className="portfolio-kicker">SMARTGANGA / YOUR NEXT CHAPTER</span><h2>Curiosity flows.<br/><span>Keep exploring.</span></h2><p>Discover the river, ask Chacha your biggest questions, and build your own journey of discovery.</p><div className="auth-story-tags"><span><Sparkles size={15}/> Learn</span><span><Waves size={15}/> Explore</span><span><ShieldCheck size={15}/> Protect</span></div></div></aside>
      <section className="auth-form-panel"><span className="portfolio-kicker">{signup ? '01 / NEW EXPLORER' : '01 / RETURNING EXPLORER'}</span><h1>{signup ? 'Begin your journey.' : 'Welcome back.'}</h1><p>{signup ? 'Create your free SmartGanga account.' : 'Sign in to keep your curiosity flowing.'}</p>{location.state?.from === '/chat' && <div className="auth-note">Your first question was free. Sign in to continue asking Chacha.</div>}
        {error && <div role="alert" className="auth-error">{error}</div>}
        <form onSubmit={e => { e.preventDefault(); authenticate(signup ? 'register' : 'login', signup ? fields : { email: fields.email, password: fields.password }); }} className="auth-fields">
          {signup && <label>Full name<div className="auth-field"><User size={18}/><input name="name" required autoComplete="name" value={fields.name} onChange={change} placeholder="Your name" disabled={busy}/></div></label>}
          <label>Email address<div className="auth-field"><Mail size={18}/><input name="email" type="email" required autoComplete="email" value={fields.email} onChange={change} placeholder="you@example.com" disabled={busy}/></div></label>
          <label>Password<div className="auth-field"><Lock size={18}/><input name="password" type={visible ? 'text' : 'password'} autoComplete={signup ? 'new-password' : 'current-password'} required minLength={signup ? 8 : undefined} value={fields.password} onChange={change} placeholder="Enter your password" disabled={busy}/><button type="button" onClick={() => setVisible(v => !v)} aria-label={visible ? 'Hide password' : 'Show password'}>{visible ? <EyeOff size={18}/> : <Eye size={18}/>}</button></div>{signup && <small>Use at least 8 characters.</small>}</label>
          <button disabled={busy || loading} className="portfolio-cta auth-submit">{busy ? 'Please wait…' : signup ? 'Create account' : 'Sign in'} <ArrowRight size={18}/></button>
        </form>
        {import.meta.env.VITE_GOOGLE_CLIENT_ID && <div className="auth-google"><span>or continue with Google</span><GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}><GoogleLogin onSuccess={r => authenticate('google-login', { googleToken: r.credential })} onError={() => setError('Google sign-in failed. Try email instead.') } theme="filled_black"/></GoogleOAuthProvider></div>}
        <p className="auth-switch">{signup ? 'Already have an account?' : 'New to SmartGanga?'} <Link state={location.state} to={signup ? '/login' : '/signup'}>{signup ? 'Sign in' : 'Create an account'}</Link></p>
        <Link to="/chat" className="quiet-link">Continue exploring as a guest <ArrowRight size={15}/></Link>
      </section>
    </div><footer className="auth-bottom"><span>SMARTGANGA / RIVER INTELLIGENCE</span><span>CONVERSATION · DISCOVERY · LEARNING</span></footer>
  </main>;
}
AuthPage.propTypes = { signup: PropTypes.bool };
