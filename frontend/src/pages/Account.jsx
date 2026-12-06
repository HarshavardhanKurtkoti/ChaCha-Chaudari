import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Award, Flame, Gamepad2, LogOut, MessageSquare, Settings, User, Waves } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SettingsPanel from 'components/SettingsPanel';
import Achievements from 'components/Achievements';
import './AccountExperience.css';

const GAME = 'gangaGameProgress:v2';
const empty = { points: 0, gamesPlayed: 0, streak: 0, badges: [], achievements: [] };
function readGame() { try { return { ...empty, ...JSON.parse(localStorage.getItem(GAME) || '{}') }; } catch { return empty; } }
export default function Account() {
  const { user, loading, isAuthenticated, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('Overview');
  const [game, setGame] = useState(readGame);
  const activity = (key) => Math.max(0, Math.round(Number(localStorage.getItem(key) || 0) / 60));
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { setName(user?.name || ''); setAge(user?.age ?? ''); }, [user]);
  if (loading) return <div className="account-experience account-shell" role="status">Checking your session…</div>;
  if (!isAuthenticated()) return <Navigate replace to="/login" />;
  const firstName = user.name?.split(' ')[0] || 'Explorer';
  const initials = (user.name || 'Explorer').split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  async function save(e) { e.preventDefault(); setBusy(true); setNotice(''); try { await updateUser({ name: name.trim(), age: age === '' ? null : Number(age) }); setNotice('Profile updated.'); } catch (e) { setNotice(e.message); } finally { setBusy(false); } }
  async function signOut() { setBusy(true); setNotice(''); try { await logout(); navigate('/login', { replace:true }); } catch (e) { setNotice(e.message); } finally { setBusy(false); } }
  return <main className="account-experience account-shell">
    <div className="portfolio-kicker">SMARTGANGA / YOUR PERSONAL SPACE</div>
    <div className="account-heading"><div><h1>Your river journey.</h1><p>Welcome back, {firstName}. Every discovery makes a difference.</p></div><button className="account-secondary" onClick={signOut} disabled={busy}><LogOut size={17}/> Sign out</button></div>
    {notice && <p role="status" className="auth-note">{notice}</p>}
    <div className="account-banner"><div className="account-avatar">{initials}</div><div><span className="portfolio-kicker">RIVER EXPLORER</span><h2>{user.name}</h2><p>{user.email}</p><span className="account-tag">Signed in</span></div><Waves className="account-water" size={170} strokeWidth={.45}/></div>
    <nav aria-label="Account sections" className="account-tabs">{['Overview','Achievements','Settings'].map((item,i) => { const Icon=[User,Award,Settings][i]; return <button key={item} aria-pressed={tab===item} onClick={()=>{setTab(item);setNotice('');}}><Icon size={17}/>{item}</button>; })}</nav>
    {tab==='Overview' && <div className="account-layout"><section className="account-panel"><span className="portfolio-kicker">01 / DISCOVERY</span><h2>River guardian progress</h2><p>Game statistics are stored on this device.</p><div className="account-metrics">{[[Award,'Points',game.points],[Gamepad2,'Games played',game.gamesPlayed],[Flame,'Day streak',game.streak]].map(([Icon,label,value])=><div key={label}><Icon size={20}/><strong>{value || 0}</strong><span>{label}</span></div>)}</div><div className="account-progress"><span>Next milestone</span><strong>{Math.min(game.points,150)}/150 pts</strong></div><div className="account-track"><div style={{width:Math.min(100,game.points/150*100)+'%'}}/></div><Link className="quiet-link" to="/games">Continue your quests <ArrowUpRight size={16}/></Link></section><section className="account-panel"><span className="portfolio-kicker">02 / WHAT'S NEXT</span><h2>Keep exploring</h2><p>Pick up where your curiosity left off.</p><Link className="account-action" to="/chat"><MessageSquare size={24}/><div><strong>Ask Chacha</strong><small>Continue your conversation</small></div><ArrowUpRight size={17}/></Link><Link className="account-action" to="/riverine_ecology"><Waves size={24}/><div><strong>Discover the river</strong><small>Explore wildlife and habitats</small></div><ArrowUpRight size={17}/></Link></section><section className="account-panel"><span className="portfolio-kicker">03 / DEVICE ACTIVITY</span><h2>Time spent exploring</h2><div className="account-metrics"><div><strong>{activity("siteTimeSeconds")}m</strong><span>On SmartGanga</span></div><div><strong>{activity("chatTalkSeconds")}m</strong><span>Voice conversations</span></div><div><strong>{game.achievements.length}</strong><span>Achievements</span></div></div></section></div>}
    {tab==='Achievements' && <section className="account-panel"><span className="portfolio-kicker">YOUR COLLECTION / ON THIS DEVICE</span><h2>Milestones & badges</h2><p>Unlock milestones by playing games and exploring the river.</p><Achievements unlockedIds={game.achievements}/>{game.badges.length>0 && <div className="account-badges">{game.badges.map(b=><span key={b} className="account-tag">{b}</span>)}</div>}</section>}
    {tab==='Settings' && <div className="account-layout"><section className="account-panel"><span className="portfolio-kicker">PERSONAL DETAILS</span><h2>Edit your profile</h2><form className="auth-fields" onSubmit={save}><label>Name<div className="auth-field"><input required value={name} onChange={e=>setName(e.target.value)}/></div></label><label>Email<div className="auth-field"><input value={user.email} readOnly/></div></label><label>Age (optional)<div className="auth-field"><input type="number" min="1" max="120" value={age} onChange={e=>setAge(e.target.value)}/></div><small>Used to personalize chat responses.</small></label><button className="portfolio-cta auth-submit" disabled={busy}>Save changes</button></form></section><SettingsPanel onResetProgress={()=>{localStorage.removeItem(GAME);setGame(empty);window.dispatchEvent(new CustomEvent('progress-reset'));}} onResetLeaderboard={()=>{localStorage.removeItem('gangaLeaderboard');window.dispatchEvent(new CustomEvent('leaderboard-reset'));}}/></div>}
  </main>;
}
