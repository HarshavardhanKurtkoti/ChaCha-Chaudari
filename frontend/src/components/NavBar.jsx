import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'hooks/useTranslation';
import { useAuth } from 'context/AuthContext';
import {
  MessageSquare,
  Compass,
  Waves,
  Landmark,
  Gamepad2,
  User,
  Menu,
  X,
  Home
} from 'lucide-react';

const NavBar = () => {
  const { t } = useTranslation();
  const { user, isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const navItems = [
    { to: '/navigation', label: t('nav.navigation') || 'Ghats', icon: Compass },
    { to: '/riverine_ecology', label: t('nav.ecology') || 'Ecology', icon: Waves },
    { to: '/warRoom_museum', label: t('nav.warroom') || 'Museum', icon: Landmark },
    { to: '/games', label: t('nav.games') || 'Quests', icon: Gamepad2 },
  ];

  const isActive = (path) => {
    if (path.startsWith('/#')) {
      return location.pathname === '/' && location.hash === path.substring(1);
    }
    return location.pathname === path;
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 flex justify-center px-3 sm:px-6 pt-4 pointer-events-none transition-all duration-300">
      <div
        className={`portfolio-nav pointer-events-auto w-full max-w-7xl mx-auto flex items-center justify-between gap-2 px-3 sm:px-6 py-2.5 rounded-2xl transition-all duration-500 ${
          scrolled
            ? 'bg-surface-950/85 backdrop-blur-xl border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.6)]'
            : 'bg-surface-900/60 backdrop-blur-lg border border-white/8 shadow-lg'
        }`}
      >
        {/* Brand / Logo */}
        <Link
          to="/"
          className="flex min-w-0 items-center gap-2 sm:gap-3 group"
          aria-label="SmartGanga Home"
        >
          <div className="relative flex items-center justify-center w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-gradient-to-tr from-ganga-600 to-ganga-400 p-0.5 shadow-glow-cyan transition-transform duration-300 group-hover:scale-105">
            <div className="w-full h-full bg-surface-950 rounded-[10px] flex items-center justify-center overflow-hidden">
              <img
                src="/assets/images/chacha-chaudhary.png"
                alt="Chacha Chaudhary"
                className="w-7 h-7 object-contain brightness-110"
                loading="eager"
              />
            </div>
            {/* Live pulsating status dot */}
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-surface-950"></span>
            </span>
          </div>

          <div className="flex flex-col min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-headline font-bold text-sm sm:text-lg tracking-tight bg-gradient-to-r from-white via-slate-100 to-ganga-300 bg-clip-text text-transparent">
                SmartGanga
              </span>
              <span className="hidden sm:inline text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-full bg-ganga-500/15 text-ganga-300 border border-ganga-500/30">
                AI
              </span>
            </div>
            <span className="text-[10px] font-sans text-slate-400 -mt-0.5 tracking-wider hidden sm:inline">
              Explore the Ganga
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden xl:flex items-center gap-1 bg-surface-950/40 p-1 rounded-xl border border-white/5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                className={`relative flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                  active
                    ? 'text-white bg-white/10 shadow-sm border border-white/10'
                    : 'text-slate-300 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 ${active ? 'text-ganga-400' : 'text-slate-400'}`} />
                <span>{item.label}</span>
                {active && (
                  <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-4 h-0.5 bg-gradient-to-r from-ganga-400 to-ganga-500 rounded-full" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Primary chat action; all other mobile destinations live in the menu. */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            aria-label="Ask Chacha" onClick={() => { setMenuOpen(false); navigate('/chat'); }}
            className="portfolio-cta flex shrink-0 items-center justify-center gap-2 min-w-[44px] h-11 px-2 sm:px-4 text-xs sm:text-sm font-semibold"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span className="hidden sm:inline">Ask Chacha</span>
          </button>

          <Link to={isAuthenticated() ? "/account" : "/login"}
            className="hidden xl:flex shrink-0 items-center justify-center w-11 h-11 rounded-xl bg-surface-950/80 border border-white/10 hover:border-ganga-400/50 text-slate-300 overflow-hidden"
            aria-label={isAuthenticated() ? 'My profile' : 'Sign in'}
          >
            {user?.picture ? <img src={user.picture} alt="" className="w-full h-full object-cover" /> : <User className="w-4 h-4" />}
          </Link>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMenuOpen(open => !open)}
            className="xl:hidden flex shrink-0 items-center justify-center w-11 h-11 rounded-xl bg-surface-950/80 border border-white/10 text-slate-300 hover:text-white"
            aria-label="Toggle navigation menu" aria-expanded={menuOpen} aria-controls="mobile-navigation"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {menuOpen && (
        <nav id="mobile-navigation" aria-label="Mobile navigation" className="pointer-events-auto xl:hidden absolute top-20 left-3 right-3 max-h-[calc(100dvh-96px)] overflow-y-auto bg-surface-950/95 backdrop-blur-2xl border border-white/10 rounded-2xl p-4 shadow-2xl flex flex-col gap-2">
          {[{ to: "/", label: "Home", icon: Home }, ...navItems].map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.to}
                to={item.to}
                aria-current={active ? "page" : undefined}
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-ganga-600/20 text-ganga-300 border border-ganga-500/30'
                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
          <div className="pt-2 border-t border-white/10">
            <Link to={isAuthenticated() ? "/account" : "/login"} onClick={() => setMenuOpen(false)}
              aria-current={isActive('/account') ? 'page' : undefined}
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-slate-300 hover:bg-white/5 hover:text-white">
              {user?.picture ? <img src={user.picture} alt="" className="w-5 h-5 rounded-full object-cover" /> : <User className="w-4 h-4" />}
              <span>{isAuthenticated() ? 'My profile & progress' : 'Profile / Sign in'}</span>
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
};

export default NavBar;
