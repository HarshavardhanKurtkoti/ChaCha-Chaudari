import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-surface-950 border-t border-white/10 py-8">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 flex flex-wrap justify-between items-center gap-5">
        <div><div className="font-semibold text-slate-100">SmartGanga</div><p className="text-xs text-slate-400 mt-1">An interactive river awareness experience.</p></div>
        <nav aria-label="Footer navigation" className="flex flex-wrap gap-5 text-sm text-slate-400"><Link to="/chat" className="hover:text-ganga-300">Ask Chacha</Link><Link to="/riverine_ecology" className="hover:text-ganga-300">Ecology</Link><Link to="/games" className="hover:text-ganga-300">Quests</Link><Link to="/account" className="hover:text-ganga-300">Account</Link></nav>
      </div>
    </footer>
  );
}
