import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import PropTypes from 'prop-types';
import { isTokenExpired } from '../utils/jwt';
import { getApiUrl } from '../config/api';

export const AuthContext = createContext({});
export const useAuth = () => useContext(AuthContext);

export async function authRequest(path, body, token) {
  const response = await fetch(getApiUrl('/auth/' + path), {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(data.error || 'Unable to connect. Please try again.'), { status: response.status });
  return data;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const clear = useCallback(() => {
    localStorage.removeItem('userToken');
    localStorage.removeItem('userProfile');
    localStorage.removeItem('chatHistory');
    setToken(null); setUser(null);
    window.dispatchEvent(new CustomEvent('user-logged-out'));
  }, []);
  const login = useCallback((next, profile) => {
    const { token: ignored, ...safe } = profile;
    void ignored;
    localStorage.setItem('userToken', next);
    localStorage.setItem('userProfile', JSON.stringify(safe));
    setToken(next); setUser(safe);
    window.dispatchEvent(new CustomEvent('user-logged-in', { detail: { token: next } }));
  }, []);
  useEffect(() => {
    let active = true;
    const restore = async () => {
      const stored = localStorage.getItem('userToken');
      if (!stored || isTokenExpired(stored)) { if (active) { if (stored) clear(); else { localStorage.removeItem('userProfile'); setUser(null); setToken(null); } setLoading(false); } return; }
      try {
        const profile = await authRequest('me', undefined, stored);
        if (active && localStorage.getItem('userToken') === stored) login(stored, profile);
      } catch (error) {
        if (active && localStorage.getItem('userToken') === stored) {
          if (error.status === 401) clear();
          else { setToken(null); setUser(null); }
        }
      } finally { if (active) setLoading(false); }
    };
    restore();
    const storage = e => { if (e.key === 'userToken') restore(); };
    window.addEventListener('storage', storage);
    return () => { active = false; window.removeEventListener('storage', storage); };
  }, [clear, login]);
  useEffect(() => {
    if (!token) return;
    const timer = setInterval(() => { if (isTokenExpired(token)) clear(); }, 1000);
    return () => clearInterval(timer);
  }, [token, clear]);
  const logout = async () => {
    if (token) await authRequest('logout', {}, token);
    clear();
  };
  const updateUser = async details => {
    const data = await authRequest('update_profile', details, token);
    login(data.token, data.user);
    return data.user;
  };
  return <AuthContext.Provider value={{ user, token, loading, login, logout, clear, updateUser, isAuthenticated: () => !!user && !isTokenExpired(token) }}>{children}</AuthContext.Provider>;
}
AuthProvider.propTypes = { children: PropTypes.node.isRequired };
export default AuthContext;
