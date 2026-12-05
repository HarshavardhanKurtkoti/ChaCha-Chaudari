import { Suspense, lazy, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, ArrowRight, MessageSquare, Compass, Waves, Landmark, Gamepad2, Mic, Globe, Box, ChevronDown } from 'lucide-react';
import CarouselsReco from 'components/CarouselsReco';
const Bot = lazy(() => import('./Bot'));

const journeys = [
  { title: 'Meet the wildlife', detail: 'Discover dolphins, gharials and the fragile habitats they call home.', to: '/riverine_ecology', Icon: Waves, image: null, index: '01', type: 'Discover' },
  { title: 'Explore the ghats', detail: 'Find Dashashwamedh Ghat in Varanasi and see how far away you are.', to: '/navigation', Icon: Compass, image: '/assets/images/namamigange1.jpg', index: '02', type: 'Navigate' },
  { title: 'Enter the museum', detail: 'Follow the story of the river, its restoration and the people protecting it.', to: '/warRoom_museum', Icon: Landmark, image: null, index: '03', type: 'Learn' },
  { title: 'Become a river guardian', detail: 'Play short conservation games and grow your personal collection of badges.', to: '/games', Icon: Gamepad2, image: null, index: '04', type: 'Play' },
];
const prompts = ['Why is the Ganga important?', 'Tell me about river dolphins', 'गंगा को स्वच्छ कैसे रखें?'];
export default function Home() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState('');
  const [interactive, setInteractive] = useState(false);
  const launch = (initialPrompt = '') => navigate('/chat', { state: { initialPrompt } });
  return (
    <div className="experience-home min-h-screen bg-surface-950 text-slate-100">
      <section className="river-hero">
        <div className="river-hero-image" aria-hidden="true"/>
        <div className="river-grid" aria-hidden="true"/>
        <div className="experience-width river-hero-inner">
          <div className="river-copy">
            <div className="portfolio-kicker flex items-center gap-2"><span className="status-light"/> SMARTGANGA / AN INTERACTIVE RIVER EXPERIENCE</div>
            <h1>One river.<br/><span>A world of stories.</span></h1>
            <p>Meet Chacha Chaudhary, your AI companion for exploring the Ganga. Ask a question, discover its wildlife, and learn how to protect it.</p>
            <form className="hero-question" onSubmit={e => {e.preventDefault(); if(question.trim()) launch(question.trim());}}>
              <MessageSquare size={20} className="text-ganga-300 shrink-0"/>
              <input aria-label="Your question for Chacha" placeholder="What would you like to explore?" value={question} onChange={e=>setQuestion(e.target.value)}/>
              <button type="submit" className="portfolio-cta" disabled={!question.trim()} aria-label="Continue to chat"><ArrowRight size={21}/></button>
            </form>
            <div className="hero-prompts">{prompts.map(p=><button key={p} onClick={()=>launch(p)}>{p}<ArrowUpRight size={13}/></button>)}</div>
            <div className="hero-actions"><button onClick={()=>launch()} className="portfolio-cta px-5 py-3 flex items-center gap-2"><Mic size={17}/> Talk to Chacha <ArrowRight size={17}/></button><a href="#journeys" className="quiet-link">Explore the river <ChevronDown size={17}/></a></div>
          </div>
          <div className="avatar-stage">
            <div className="stage-top"><span className="portfolio-kicker">01 / YOUR GUIDE</span><span className="stage-label"><Globe size={14}/> EN / हिन्दी</span></div>
            <div className="stage-scene">
              <div className="stage-orbit orbit-one"/><div className="stage-orbit orbit-two"/><div className="stage-orbit orbit-three"/>
              {interactive ? <Suspense fallback={<div className="stage-loading">Loading 3D guide…</div>}><Bot /></Suspense> : <div className="stage-portrait"><img src="/assets/images/chacha-chaudhary.png" alt="Chacha Chaudhary"/><span className="stage-spark">✦</span></div>}
            </div>
            <div className="stage-bottom"><div><span className="portfolio-kicker">MEET YOUR COMPANION</span><h2>Chacha Chaudhary</h2><p>Text and voice conversations</p></div><button className="stage-toggle" onClick={()=>setInteractive(v=>!v)} aria-pressed={interactive}><Box size={17}/>{interactive?'2D view':'Explore in 3D'}</button></div>
          </div>
          <div className="hero-foot"><span><span className="status-light"/> Explore at your own pace</span><span>CONVERSATION · DISCOVERY · LEARNING</span></div>
        </div>
      </section>
      <div className="experience-width">
        <section id="journeys" className="journey-section scroll-mt-28">
          <div className="section-intro"><div><div className="portfolio-kicker">02 / CHOOSE YOUR PATH</div><h2>How do you want<br/>to explore?</h2></div><p>Four ways to connect with the river, whether you're curious, planning a visit or learning through play.</p></div>
          <div className="journey-grid">{journeys.map(({title,detail,to,Icon,image,index,type})=><Link key={to} to={to} className="journey-card"><div className={image ? "journey-image" : "journey-image journey-illustration"} style={image ? {backgroundImage:'linear-gradient(0deg, #080d10b8, transparent), url('+image+')'} : undefined}><span className="stage-label">{index} / {type}</span><Icon size={28}/></div><div className="journey-content"><h3>{title}</h3><p>{detail}</p><span className="journey-arrow">Explore <ArrowUpRight size={18}/></span></div></Link>)}</div>
        </section>
        <section className="journey-section"><div className="section-intro"><div><div className="portfolio-kicker">03 / FIELD NOTES</div><h2>Life beneath the surface.</h2></div><Link to="/riverine_ecology" className="quiet-link">Explore ecology <ArrowUpRight size={17}/></Link></div><CarouselsReco onPromptSelect={launch}/></section>
        <section className="closing-panel"><div><div className="portfolio-kicker">04 / KEEP EXPLORING</div><h2>Curiosity is the first step.</h2><p>Start with one question. See where the river takes you.</p></div><button className="portfolio-cta px-5 py-3 flex gap-2 items-center" onClick={()=>launch()}>Ask Chacha <ArrowRight size={18}/></button></section>
      </div>
    </div>
  );
}
