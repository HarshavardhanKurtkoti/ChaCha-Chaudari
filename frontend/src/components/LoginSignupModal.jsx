import { useMemo, useState } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import PropTypes from 'prop-types';
import { decodeJwt, passwordStrength } from 'utils/jwt';
import AgePromptModal from './AgePromptModal';

const LoginSignupModal = ({ isOpen, onClose, onAuthenticate }) => {
  const [isSignup, setIsSignup] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState('');
  const [name, setName] = useState('');
  const [showAgeModal, setShowAgeModal] = useState(false);
  const [pendingProfile, setPendingProfile] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const details = isSignup ? { name, email, password, age: age ? Number(age) : undefined } : { email, password };
    setBusy(true); setError('');
    try { await onAuthenticate(details, isSignup); setPassword(''); }
    catch(err) { setError(err.message || 'Unable to continue. Please try again.'); }
    finally { setBusy(false); }
  };

  // Read Google OAuth Client ID from environment (set in Vercel as VITE_GOOGLE_CLIENT_ID)
  const CLIENT_ID =
    import.meta?.env?.VITE_GOOGLE_CLIENT_ID ||
    import.meta?.env?.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
    '';

  const handleGoogleAuth = async (credentialResponse) => {
    try {
      // Backend base URL: use VITE_API_BASE_URL in production; dev uses Vite proxy at /api
      const apiBase = import.meta?.env?.DEV
        ? '/api'
        : (import.meta?.env?.VITE_API_BASE_URL || '/api');
      const googleToken = credentialResponse.credential;

      // Decode profile info from ID token and persist locally for UI personalization
      const payload = decodeJwt(googleToken) || {};
      let profile = {
        name: payload.name || payload.given_name || payload.email?.split('@')[0] || 'User',
        email: payload.email || '',
        picture: payload.picture || null,
        // Google does not expose age directly; keep null and we can ask user later
        age: null,
        provider: 'google',
        updatedAt: Date.now(),
      };

      // If id_token didn't include a picture, try Google's tokeninfo endpoint as a fallback
      if (!profile.picture && googleToken) {
        try {
          const infoRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(googleToken)}`);
          if (infoRes && infoRes.ok) {
            const infoJson = await infoRes.json().catch(() => null);
            if (infoJson && infoJson.picture) {
              profile.picture = infoJson.picture;
            }
          }
        } catch (e) {
          // non-fatal; we'll continue without picture
          console.debug('tokeninfo fetch failed', e);
        }
      }

      // Proceed with backend login/signup in the background (optional)
      // If your backend doesn’t yet implement these endpoints, this will
      // fail quietly without blocking the UI.
      const endpoint = isSignup ? `${apiBase}/auth/google-signup` : `${apiBase}/auth/google-login`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ googleToken }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.token) {
        localStorage.setItem('userProfile', JSON.stringify(profile));
        window.dispatchEvent(new CustomEvent('profile-updated', { detail: profile }));
        localStorage.setItem('userToken', data.token);
        // notify app that user is logged in
        window.dispatchEvent(new CustomEvent('user-logged-in', { detail: { token: data.token } }));

        // If backend JWT already includes age/name, update local profile and skip modal
        const jwtPayload = decodeJwt(data.token) || {};
        const claimedAge = typeof jwtPayload.age === 'number' ? jwtPayload.age : null;
        const claimedName = jwtPayload.name || profile.name;
        if (claimedAge != null) {
          const merged = { ...profile, name: claimedName, age: claimedAge, updatedAt: Date.now() };
          localStorage.setItem('userProfile', JSON.stringify(merged));
          window.dispatchEvent(new CustomEvent('profile-updated', { detail: merged }));
          // Close the auth modal since we're fully set up
          onClose();
          return;
        }
      } else {
        // Non-blocking notice; the popup is already closed.
        setError('Google sign-in could not be completed. Try email instead.');
        return;
      }

      // Ask for both (name+age) only if age is still missing
      setPendingProfile(profile);
      setShowAgeModal(true);

    } catch (err) {
      setError('Google sign-in could not be completed. Please try again.');
    }
  };

  // Check current origin vs common dev origins and a configured FRONTEND_URL
  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const envFrontend = import.meta.env.VITE_FRONTEND_URL || import.meta.env.FRONTEND_URL || null;
  const allowedDevOrigins = [
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
    'https://cha-cha-chaudari.vercel.app',
    envFrontend,
  ].filter(Boolean);
  const originOk = allowedDevOrigins.includes(currentOrigin);

  // For debugging, print the origin and clientId to console
  try {
    console.debug('LoginSignupModal origin check', { currentOrigin, allowedDevOrigins });
  } catch (e) { /* ignore */ }

  if (!isOpen) return null;

  return (
  <>
      <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-surface-900 text-slate-100 rounded-2xl shadow-2xl w-full max-w-md md:max-w-lg border border-white/10">
          <div role="dialog" aria-modal="true" aria-label={isSignup ? "Create account" : "Sign in"} className="p-6 md:p-8 max-h-[90dvh] overflow-y-auto"><div className="flex items-center justify-between mb-5"><span className="portfolio-kicker">SMARTGANGA / ACCOUNT</span><button onClick={onClose} aria-label="Close sign in" className="text-slate-300 text-2xl px-2">×</button></div>
            <h2 className="text-2xl md:text-3xl font-extrabold text-ganga-300 mb-2">{isSignup ? 'Create an Account' : 'Welcome Back'}</h2>
            <p className="text-sm text-slate-400 mb-5">Keep your profile ready for the next visit. You can also explore without signing in.</p><form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Name</label>
                <input
                  type="text"
                  placeholder="Your Name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-2 border border-white/15 bg-surface-950 text-white rounded-lg focus:ring-2 focus:ring-ganga-500 focus:outline-none text-base"
                  required
                />
              </div>
            )}
            {isSignup && (
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Age</label>
                <input
                  type="number"
                  min="1"
                  max="120"
                  placeholder="Your Age"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-4 py-2 border border-white/15 bg-surface-950 text-white rounded-lg focus:ring-2 focus:ring-ganga-500 focus:outline-none text-base"
                  required
                />
                <p className="mt-1 text-xs text-slate-400">We’ll use age to tailor games and chat difficulty.</p>
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
              <input
                type="email"
                placeholder="Your Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border border-white/15 bg-surface-950 text-white rounded-lg focus:ring-2 focus:ring-ganga-500 focus:outline-none text-base"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">Password</label>
              <input
                type="password"
                placeholder="Your Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border border-white/15 bg-surface-950 text-white rounded-lg focus:ring-2 focus:ring-ganga-500 focus:outline-none text-base"
                required
              />
              {isSignup && (
                <PasswordMeter password={password} />
              )}
            </div>
            {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
            <button type="submit" disabled={busy} className="portfolio-cta w-full py-3">{busy ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}</button>
            <button type="button" onClick={()=>{setIsSignup(v=>!v);setError('')}} className="quiet-link w-full justify-center">{isSignup ? 'Already have an account? Sign in' : 'New here? Create an account'}</button>
          </form>
          <div className="mt-5 pt-4 border-t border-white/10 text-center">
            {CLIENT_ID && originOk ? <GoogleOAuthProvider clientId={CLIENT_ID}><GoogleLogin onSuccess={handleGoogleAuth} onError={()=>setError('Google sign-in failed. Please try email instead.')} useOneTap={false}/></GoogleOAuthProvider> : <p className="text-xs text-slate-400">Google sign-in is unavailable on this URL. Email sign-in is still available.</p>}
          </div>
          </div>
        </div>
      </div>

      {/* Age/Name prompt modal for Google auth flow */}
      <AgePromptModal
        isOpen={showAgeModal}
        defaultName={pendingProfile?.name || ''}
        defaultAvatar={pendingProfile?.picture || ''}
        onSave={async ({ name: newName, age: newAge }) => {
          try {
            // Merge and persist locally
            const merged = { ...(pendingProfile || {}), name: newName, age: newAge, updatedAt: Date.now() };
            localStorage.setItem('userProfile', JSON.stringify(merged));
            window.dispatchEvent(new CustomEvent('profile-updated', { detail: merged }));

            // Persist to backend if token available and refresh JWT
            const userToken = localStorage.getItem('userToken');
            const apiBase = import.meta?.env?.DEV
              ? '/api'
              : (import.meta?.env?.VITE_API_BASE_URL || '/api');
            if (userToken) {
              const safeToken = (userToken && userToken !== 'null') ? userToken : null;
              const updHeaders = { 'Content-Type': 'application/json' };
              if (safeToken) updHeaders['Authorization'] = `Bearer ${safeToken}`;
              const upd = await fetch(`${apiBase}/auth/update_profile`, {
                method: 'POST',
                headers: updHeaders,
                body: JSON.stringify({ age: newAge, name: newName }),
              });
              const updData = await upd.json().catch(() => ({}));
              if (upd.ok && updData?.token) {
                localStorage.setItem('userToken', updData.token);
                window.dispatchEvent(new CustomEvent('user-logged-in', { detail: { token: updData.token } }));
              }
            }
          } catch (e) {
            console.warn('Failed to persist profile:', e);
          } finally {
            setShowAgeModal(false);
            setPendingProfile(null);
            onClose();
          }
        }}
        onCancel={() => {
          setShowAgeModal(false);
          setPendingProfile(null);
          // Close the auth modal; user can continue without age if they choose
          onClose();
        }}
      />
    </>
  );
};

export default LoginSignupModal;

LoginSignupModal.propTypes = {
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onAuthenticate: PropTypes.func.isRequired,
};

function PasswordMeter({ password }) {
  const s = useMemo(() => passwordStrength(password), [password]);
  const percent = Math.min(100, (s.score / 5) * 100);
  const color = percent > 75 ? 'bg-emerald-500' : percent > 50 ? 'bg-yellow-500' : 'bg-rose-500';
  return (
    <div className="mt-2">
      <div className="h-2 w-full bg-gray-200 rounded">
        <div className={`h-2 ${color} rounded`} style={{ width: `${percent}%` }} />
      </div>
      <div className="text-xs text-slate-400 mt-1">Strength: {s.label}</div>
    </div>
  );
}

PasswordMeter.propTypes = {
  password: PropTypes.string,
};
