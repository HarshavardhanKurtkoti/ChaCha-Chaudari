import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Fish, Waves, Trees, Compass } from 'lucide-react';
const DEFAULT_RECOMMENDATIONS = [
  {
    id: 1,
    title: 'Gangetic River Dolphin',
    tag: 'Flagship Species',
    desc: 'The National Aquatic Animal of India, blind by nature and navigating via echolocation. A vital indicator of freshwater health.',
    prompt: 'Tell me about the Gangetic Dolphin and its conservation.',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  },
  {
    id: 2,
    title: 'Gharial Recovery',
    tag: 'Critically Endangered',
    desc: 'Specialized fish-eating crocodilians thriving in deep, fast-flowing pools of the Ganga and Chambal tributaries.',
    prompt: 'How is Namami Gange helping Gharial populations?',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  },
  {
    id: 3,
    title: 'Hilsa Fish Migration',
    tag: 'River Connectivity',
    desc: 'Navigation locks and fish passes are being created at Farakka Barrage to enable Hilsa to swim upstream to spawn.',
    prompt: 'What are fish passes and how do they help Hilsa in Ganga?',
    badgeColor: 'bg-ganga-500/20 text-ganga-300 border-ganga-500/30',
  },
  {
    id: 4,
    title: 'Afforestation Along Banks',
    tag: 'Ecosystem Restoration',
    desc: 'Over 30,000 hectares planted with native riverine trees to curb soil erosion and filter surface runoff.',
    prompt: 'What afforestation projects are active under Namami Gange?',
    badgeColor: 'bg-teal-500/20 text-teal-300 border-teal-500/30',
  },
];

const icons = [Fish, Waves, Compass, Trees];
export default function CarouselsReco({ items = DEFAULT_RECOMMENDATIONS, onPromptSelect }) {
  const navigate = useNavigate();
  const activeItems = items?.length ? items : DEFAULT_RECOMMENDATIONS;
  return <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">{activeItems.map((item,i)=>{
    const Icon = icons[i % icons.length];
    return <article className="portfolio-card p-5 flex flex-col" key={item.id || i}>
      <div className="flex items-center justify-between gap-2 mb-5"><Icon className="text-ganga-300" size={24}/><span className="portfolio-kicker text-right">0{i+1} / FIELD NOTE</span></div>
      <span className="text-xs text-ganga-300 mb-2">{item.tag}</span><h3 className="text-lg font-semibold">{item.title}</h3><p className="text-sm text-slate-400 leading-relaxed mt-2">{item.desc}</p>
      <button className="quiet-link mt-auto pt-5 text-left justify-between" onClick={()=>onPromptSelect ? onPromptSelect(item.prompt) : navigate('/chat',{state:{initialPrompt:item.prompt}})}>Ask about this <ArrowUpRight size={17}/></button>
    </article>;
  })}</div>;
}
CarouselsReco.propTypes = {items:PropTypes.array, onPromptSelect:PropTypes.func};
