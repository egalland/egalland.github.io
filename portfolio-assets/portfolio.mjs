import {themeSwitch,themeUrl} from './theme-switch.mjs?v=dossier2';
import './portfolio-content.mjs?v=inline1';
import {THEMES,normalizeTheme,createThemeManager} from './theme-manager.mjs?v=crew2';
import {createPortfolioMenu} from './context-menu.mjs?v=tour1';

const root=document.documentElement,status=document.querySelector('#theme-status');
const preference=matchMedia('(prefers-reduced-motion: reduce)');
let started=false,selected='curseurs',userPaused=false,projectMenu=null;
try{userPaused=localStorage.getItem('redline-lab-motion')==='paused';}catch{}
function readingPosition(){
 const elements=[...document.querySelectorAll('#home,.project,.lab-card,.related-piece,#inktober,#about,#contact')];
 const visible=elements.filter(el=>{
  const r=(el.querySelector('.inktober-layout')||el).getBoundingClientRect();
  // Garder la cible tant qu’elle reste visible quand le clavier mobile se replie.
  if(el.id===location.hash.slice(1))return r.bottom>105&&r.top<innerHeight-60;
  return r.bottom>innerHeight*.3&&r.top<innerHeight*.7;
 });
 const el=visible.find(node=>node.id===location.hash.slice(1))||visible.sort((a,b)=>Math.abs(a.getBoundingClientRect().top-100)-Math.abs(b.getBoundingClientRect().top-100))[0];
 if(!el)return null;const r=el.getBoundingClientRect();return {el,ratio:(100-r.top)/Math.max(1,r.height)};
}
function setAppearance(theme){
 const position=started?readingPosition():null;
 root.dataset.theme=theme;document.body.classList.toggle('paused',preference.matches||userPaused);
 root.dataset.motion=preference.matches||userPaused?'paused':'active';
 if(position){const r=position.el.getBoundingClientRect();scrollTo({top:scrollY+r.top+position.ratio*r.height-100,behavior:'instant'});}
}
const manager=createThemeManager({
 apply:setAppearance,
 async load(name,options){
  if(name==='curseurs')return import('./themes/cursors.mjs?v=tempo1');
  if(name==='points'){
   const module=await import('./themes/points.mjs?v=kinetic1');const forms=await module.prepare(options.count);
   return {start:settings=>module.start({...settings,forms})};
  }
  throw new Error('Moteur inconnu : '+name);
 },
 report({theme,status:state,error}){
  root.dataset.themeStatus=state;
  status.textContent=state==='loading'?'Chargement du thème '+THEMES[theme].label+'.':state==='ready'?'Thème '+THEMES[theme].label+' activé.':'Le thème n’a pas pu se charger. Le contenu reste accessible.';
  if(error)console.error('Chargement du thème',error);
  projectMenu?.refresh();
 }
});
async function choose(theme,{save=true}={}){
 if(['points','chrome','dossier'].includes(theme)){
  const id=(started?readingPosition()?.el.id:null)||location.hash.slice(1)||'home';
  location.assign(themeUrl(theme,id));return;
 }
 selected=normalizeTheme(theme);
 const promise=manager.select(selected,{reduced:preference.matches||userPaused,resume:started,count:innerWidth<=700?1680:2800});started=true;
 if(save){try{localStorage.setItem('portfolio-theme',selected);}catch{}const url=new URL(location.href);url.searchParams.set('theme',selected);history.replaceState(null,'',url);}
 await promise;
}
const updateLinks = themeSwitch();
function syncSwitch() {
 updateLinks(readingPosition()?.el.id || location.hash.slice(1) || 'home');
}
let pending = false;
addEventListener('scroll', () => {
 if (pending) return;
 pending = true;
 requestAnimationFrame(() => { pending = false; syncSwitch(); });
}, {passive:true});
addEventListener('findproject',event=>{
 const id=event.detail,project=document.getElementById(id);
 if(!project)return;
 event.preventDefault();
 if(location.hash!=='#'+id)history.pushState(null,'','#'+id);
 updateLinks(id);
 const target=project.querySelector('.inktober-layout')||project;
 const block=target.getBoundingClientRect().height>innerHeight-120?'start':'center';
 target.scrollIntoView({block,behavior:preference.matches?'instant':'smooth'});
});
addEventListener('hashchange',syncSwitch);
addEventListener('pageshow',syncSwitch);
syncSwitch();
projectMenu=createPortfolioMenu({
 getState:()=>({theme:selected,paused:userPaused||preference.matches,reduced:preference.matches}),
 onTheme:theme=>choose(theme),
 onPause:()=>{if(preference.matches)return;userPaused=!userPaused;try{localStorage.setItem('redline-lab-motion',userPaused?'paused':'active');}catch{}choose(selected,{save:false});}
});
preference.addEventListener('change',()=>choose(selected,{save:false}));
addEventListener('pagehide',()=>manager.stop());
addEventListener('pageshow',event=>{if(event.persisted)choose(selected,{save:false});});
const requested=new URL(location.href).searchParams.get('theme')||'curseurs';
choose(requested,{save:!['points','chrome','dossier','curseurs'].includes(requested)});
