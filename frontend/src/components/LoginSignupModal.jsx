import { useMemo, useState } from 'react';
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';
import PropTypes from 'prop-types';
import { decodeJwt, passwordStrength } from 'utils/jwt';
import AgePromptModal from './AgePromptModal';

const LoginSignupModal = ({ isOpen, onClose, onAuthenticate }) => {
  const [isSignup, setIsSignup] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [age, setAge] = useState('');
  const [name, setName] = useState('');
  const [showAgeModal, setShowAgeModal] = useState(false);
  const [pendingProfile, setPendingProfile] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const details = isSignup ? { name, email, password, age: age ? Number(age) : undefined } : { email, password };
    await onAuthenticate(details, isSignup);
    // Persist a lightweight profile locally (backend wiring later)
    try {
      const profile = {
        name: isSignup ? name : email.split('@')[0],
        email,
        picture: null,
        age: age ? Number(age) : null,
        provider: 'password',
        updatedAt: Date.now(),
      };
      localStorage.setItem('userProfile', JSON.stringify(profile));
      // notify app that profile is available (treat as logged in for UI)
      window.dispatchEvent(new CustomEvent('profile-updated', { detail: profile }));
      window.dispatchEvent(new CustomEvent('user-logged-in', { detail: { provider: profile.provider } }));
    } catch {/* ignore */}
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

      localStorage.setItem('userProfile', JSON.stringify(profile));

      // notify app that profile is available
      window.dispatchEvent(new CustomEvent('profile-updated', { detail: profile }));
      // mark user as logged in for UI purposes even if backend token absent
      window.dispatchEvent(new CustomEvent('user-logged-in', { detail: { provider: 'google' } }));
      // Prefill the auth form inputs (editable by the user)
      try {
        if (profile.name) setName(profile.name);
        if (profile.email) setEmail(profile.email);
      } catch { /* ignore */ }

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
        console.warn('Google auth backend call did not succeed:', data);
      }

      // Ask for both (name+age) only if age is still missing
      setPendingProfile(profile);
      setShowAgeModal(true);

    } catch (err) {
      console.error('Google auth error:', err);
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

  // If clientId is missing, show a helpful configuration message instead of
  // attempting Google auth (which would open a popup that errors with 400).
  if (!CLIENT_ID) {
    return (
      <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
        <div className="bg-surface-900 text-slate-100 rounded-2xl shadow-2xl w-full max-w-md md:max-w-lg border border-white/10 p-6">
          <h2 className="text-xl font-bold text-rose-700 mb-3">Google Sign-in is not configured</h2>
          <p className="text-sm text-slate-300 mb-2">Missing Vite environment variable <code className="bg-surface-800 px-1 rounded">VITE_GOOGLE_CLIENT_ID</code>.</p>
          <ol className="list-decimal list-inside text-sm text-slate-300 space-y-1">
            <li>Create or edit <code className="bg-surface-800 px-1 rounded">frontend/.env.local</code>.</li>
            <li>Add: <code className="bg-surface-800 px-1 rounded break-all">VITE_GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com</code></li>
            <li>Ensure Authorized JavaScript origin includes <code className="bg-surface-800 px-1 rounded">{currentOrigin}</code> in Google Cloud Console.</li>
            <li>Restart the Vite dev server to apply env changes.</li>
          </ol>
          <div className="mt-4 flex justify-end">
            <button onClick={onClose} className="px-4 py-2 bg-surface-800 text-slate-300 rounded-lg hover:bg-gray-300 text-sm">Close</button>
          </div>
        </div>
      </div>
    );
  }

  return (
  <GoogleOAuthProvider clientId={CLIENT_ID}>
      <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-surface-900 text-slate-100 rounded-2xl shadow-2xl w-full max-w-md md:max-w-lg border border-white/10">
          <div className="p-6 md:p-8 max-h-[90vh] overflow-y-auto">
            <h2 className="text-2xl md:text-3xl font-extrabold text-ganga-300 mb-4 text-center">{isSignup ? 'Create an Account' : 'Welcome Back'}</h2>
            <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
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
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => setIsSignup(!isSignup)}
                className="text-ganga-600 hover:text-ganga-800 text-sm underline"
              >
                {isSignup ? 'Already have an account? Log In' : 'Don’t have an account? Sign Up'}
              </button>
              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-surface-800 text-slate-300 rounded-lg hover:bg-gray-300 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-ganga-600 text-white rounded-lg hover:bg-ganga-700 text-sm"
                >
                  {isSignup ? 'Sign Up' : 'Log In'}
                </button>
              </div>
            </div>
          </form>
          <div className="mt-4">
            {!originOk ? (
              <div className="rounded-md border border-yellow-300 bg-yellow-50 p-4 text-sm text-yellow-900">
                <div className="font-semibold mb-2">Google Sign-in blocked by origin</div>
                <div className="mb-2">The current page origin <code className="bg-surface-800 px-1 rounded">{currentOrigin}</code> is not authorized for this OAuth client.</div>
                <div className="mb-2">To fix this, open the Google Cloud Console → APIs &amp; Services → Credentials, edit the OAuth Client ID, and add the origin below to <strong>Authorized JavaScript origins</strong>:</div>
                <div className="flex items-center gap-2 mb-2">
                  <code className="bg-surface-800 px-2 py-1 rounded">{currentOrigin}</code>
                  <button onClick={() => navigator.clipboard?.writeText(currentOrigin)} className="px-2 py-1 bg-gray-800 text-white rounded text-xs">Copy</button>
                </div>
                <div className="mb-2">Also ensure this Client ID is the same one used in your app:</div>
                <div className="flex items-center gap-2">
                  <code className="bg-surface-800 px-2 py-1 rounded break-all">{CLIENT_ID}</code>
                  <button onClick={() => navigator.clipboard?.writeText(CLIENT_ID)} className="px-2 py-1 bg-gray-800 text-white rounded text-xs">Copy</button>
                </div>
                <div className="mt-3 text-xs text-slate-300">After updating, wait a few minutes and reload the page. One Tap is disabled in dev to prevent the 403.</div>
              </div>
            ) : (
              <GoogleLogin
                onSuccess={handleGoogleAuth}
                onError={() => alert('Google authentication failed')}
                useOneTap={false}
                className="w-full flex justify-center"
              />
            )}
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
    </GoogleOAuthProvider>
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
