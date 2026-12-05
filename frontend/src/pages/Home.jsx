import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, ArrowRight, MessageSquare, Compass, Waves, Landmark, Gamepad2, Mic, Globe } from 'lucide-react';
import CarouselsReco from 'components/CarouselsReco';
import { useNavigate } from 'react-router-dom';

const Bot = lazy(() => import('./Bot'));
const experiences = [
  { number: '01', title: 'Ghats radar', detail: 'Find your bearings and explore the sacred ghats along the river.', to: '/navigation', Icon: Compass },
  { number: '02', title: 'River ecology', detail: 'Discover the species and ecosystems that make the Ganga extraordinary.', to: '/riverine_ecology', Icon: Waves },
  { number: '03', title: 'Virtual museum', detail: 'Explore conservation, restoration and the story of the river basin.', to: '/warRoom_museum', Icon: Landmark },
  { number: '04', title: 'Eco quests', detail: 'Learn by playing, earn badges and build your conservation streak.', to: '/games', Icon: Gamepad2 },
];
const prompts = [
  'Tell me about the Ganges River Dolphin',
  'गंगा आरती और दशाश्वमेध घाट का इतिहास',
  'How do sewage treatment plants protect the river?',
];

export default function Home() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();
  const launch = (initialPrompt = '') => navigate('/chat', { state: { initialPrompt } });
  return (
    <div className="portfolio-hero min-h-screen bg-surface-950 text-slate-100 pt-28 pb-20">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 portfolio-kicker">
          <span>SmartGanga / Interactive experience</span><span className="hidden sm:inline">01 — Explore</span>
        </div>
        <section className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center py-12 lg:py-20">
          <motion.div className="lg:col-span-7" initial={reduced ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .42 }}>
            <div className="portfolio-kicker mb-5 flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-ganga-400" /> An AI guide to the Ganga</div>
            <h1 className="font-headline text-[clamp(3rem,7vw,6rem)] leading-[.98] font-semibold tracking-tighter">Meet Chacha.<br/><span className="text-ganga-300">Discover the river.</span></h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-slate-300">Explore the Ganga through a conversational 3D avatar, bilingual intelligence, interactive exhibits and hands-on learning.</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <button onClick={() => launch()} className="portfolio-cta px-5 py-3 flex items-center gap-3"><MessageSquare size={18}/> Start a conversation <ArrowRight size={18}/></button>
              <a href="#experiences" className="px-5 py-3 rounded-lg border border-white/15 hover:border-ganga-300 flex items-center gap-2">Explore experiences <ArrowUpRight size={17}/></a>
            </div>
            <div className="mt-9 border-t border-white/10 pt-5"><span className="portfolio-kicker">Try asking</span><div className="flex flex-col gap-2 mt-3 items-start">{prompts.map(prompt => <button key={prompt} onClick={() => launch(prompt)} className="text-left text-sm flex items-center gap-3 text-slate-300 hover:text-ganga-300 py-1.5"><ArrowUpRight size={15} className="shrink-0 text-ganga-400"/>{prompt}</button>)}</div></div>
          </motion.div>
          <div className="lg:col-span-5 portfolio-card overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 portfolio-kicker"><span>Interactive avatar</span><span>3D / 01</span></div>
            <div className="relative aspect-[4/4] bg-gradient-to-b from-surface-800 to-surface-950">
              <Suspense fallback={<div className="h-full grid place-items-center text-slate-400 text-sm">Loading avatar…</div>}><Bot /></Suspense>
            </div>
            <div className="p-5 border-t border-white/10 flex items-center justify-between flex-wrap gap-3">
              <div><div className="font-semibold">Chacha Chaudhary</div><div className="text-sm text-slate-400">Ganga awareness companion</div></div>
              <span className="flex items-center gap-2 text-xs text-ganga-300"><Mic size={15}/><Globe size={15}/> Hindi / English</span>
            </div>
          </div>
        </section>
        <section id="experiences" className="scroll-mt-28 py-12 border-t border-white/10">
          <div className="portfolio-kicker mb-3">02 / Experiences</div>
          <h2 className="font-headline text-4xl sm:text-5xl font-semibold mb-8">Choose your journey.</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {experiences.map(({number,title,detail,to,Icon}) => <Link to={to} key={to} className="portfolio-card p-6 flex flex-col min-h-[230px] group"><div className="flex items-center justify-between"><Icon size={26} className="text-ganga-300"/><span className="portfolio-kicker">{number}</span></div><h3 className="text-xl font-semibold mt-8">{title}</h3><p className="text-sm text-slate-400 mt-2 leading-relaxed">{detail}</p><span className="mt-auto pt-6 flex items-center justify-between text-sm text-ganga-300">Explore <ArrowUpRight size={17}/></span></Link>)}
          </div>
        </section>
        <section className="py-12 border-t border-white/10">
          <div className="portfolio-kicker mb-3">03 / Discover</div>
          <div className="flex flex-wrap justify-between items-end gap-4 mb-8"><h2 className="text-4xl sm:text-5xl font-semibold">Life along the river.</h2><Link to="/riverine_ecology" className="text-ganga-300 flex gap-2 items-center">View ecology <ArrowUpRight size={17}/></Link></div>
          <CarouselsReco onPromptSelect={launch}/>
        </section>
      </div>
    </div>
  );
}
