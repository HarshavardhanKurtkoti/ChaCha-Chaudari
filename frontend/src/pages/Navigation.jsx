import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, MapPin, Navigation as NavIcon, ArrowUpRight, LocateFixed } from 'lucide-react';
const destination = {lat:25.3062, lon:83.0107};
function distanceBetween(a,b) {
 const rad=x=>x*Math.PI/180;
 const dLat=rad(b.lat-a.lat), dLon=rad(b.lon-a.lon);
 const x=Math.sin(dLat/2)**2+Math.cos(rad(a.lat))*Math.cos(rad(b.lat))*Math.sin(dLon/2)**2;
 return Math.round(6371*2*Math.asin(Math.sqrt(Math.min(1,x))));
}
export default function Navigation(){
 const [position,setPosition]=useState(null);
 const [status,setStatus]=useState('idle');
 const [center,setCenter]=useState(destination);
 const locate=()=>{
  if(!navigator.geolocation){setStatus('unsupported');return;}
  setStatus('loading');
  navigator.geolocation.getCurrentPosition(({coords})=>{setPosition({lat:coords.latitude,lon:coords.longitude});setStatus('ready');},()=>setStatus('denied'),{timeout:12000,maximumAge:60000});
 };
 const url='https://www.openstreetmap.org/export/embed.html?bbox='+[center.lon-.025,center.lat-.025,center.lon+.025,center.lat+.025].join('%2C')+'&layer=mapnik&marker='+center.lat+'%2C'+center.lon;
 return <div className="min-h-screen bg-surface-950 pt-28 pb-20"><div className="experience-width">
  <div className="section-intro border-b border-white/10 pb-7"><div><div className="portfolio-kicker">EXPLORE / 02</div><h1 className="text-5xl sm:text-6xl font-semibold tracking-tighter mt-3">Find the sacred ghats.</h1></div><p>Explore the location of Dashashwamedh Ghat without sharing your own location.</p></div>
  <div className="grid lg:grid-cols-12 gap-5 items-stretch">
   <div className="lg:col-span-8 portfolio-card overflow-hidden"><div className="flex justify-between items-center p-4 border-b border-white/10"><span className="portfolio-kicker flex gap-2 items-center"><MapPin size={15}/> {center===destination?'Varanasi / Dashashwamedh Ghat':'Your location'}</span><span className="text-xs text-slate-400">OpenStreetMap</span></div><iframe title="Map of selected location" src={url} loading="lazy" className="w-full h-[360px] sm:h-[480px] border-0" /><div className="p-4 flex gap-3 flex-wrap"><button onClick={()=>setCenter(destination)} className="stage-toggle"><MapPin size={16}/> Show ghat</button>{position&&<button onClick={()=>setCenter(position)} className="stage-toggle"><LocateFixed size={16}/> Show my location</button>}<a className="quiet-link ml-auto" href="https://www.openstreetmap.org/?mlat=25.3062&mlon=83.0107#map=15/25.3062/83.0107" target="_blank" rel="noreferrer">Open full map <ArrowUpRight size={16}/></a></div></div>
   <aside className="lg:col-span-4 portfolio-card p-6 flex flex-col"><div className="portfolio-kicker">DESTINATION / 01</div><h2 className="text-3xl font-semibold mt-4">Dashashwamedh Ghat</h2><p className="text-sm text-slate-400 mt-2">Varanasi, Uttar Pradesh</p><p className="text-slate-300 text-sm leading-relaxed mt-5">Discover one of the city's iconic riverfront ghats and the tradition of Ganga Aarti.</p><div className="border-y border-white/10 py-6 my-6"><span className="portfolio-kicker flex items-center gap-2"><Compass size={16}/> DISTANCE FROM YOU</span>{position?<div className="text-4xl font-semibold text-ganga-300 mt-3">{distanceBetween(position,destination).toLocaleString()} km</div>:<p className="text-slate-400 mt-3 text-sm">Optional: calculate your straight-line distance to the ghat.</p>}<button disabled={status==='loading'} onClick={locate} className="portfolio-cta mt-4 py-3 px-4 flex items-center gap-2"><NavIcon size={17}/>{status==='loading'?'Finding your location…':position?'Refresh distance':'Use my location'}</button><p role="status" className="text-xs text-slate-400 mt-3">{status==='denied'?'Location unavailable. You can still explore the map.':status==='unsupported'?'Location is not supported on this device.':position?'Straight-line distance, not a driving route.':'Your location is used here to calculate distance.'}</p></div><Link to="/chat" state={{initialPrompt:'Tell me about the Ganga Aarti at Dashashwamedh Ghat.'}} className="quiet-link mt-auto">Ask Chacha about the ghat <ArrowUpRight size={17}/></Link></aside>
  </div>
 </div></div>;
}
