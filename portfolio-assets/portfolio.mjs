import {motion} from '/portfolio-assets/motion.mjs?v=nav2';
import {themeSwitch,themeUrl} from './theme-switch.mjs?v=games1';
import './portfolio-content.mjs?v=games1';
import {THEMES,normalizeTheme,createThemeManager} from './theme-manager.mjs?v=crew2';
import {createPortfolioMenu} from './context-menu.mjs?v=atelier1';

const root=document.documentElement,status=document.querySelector('#theme-status');
let started=false,selected='curseurs',projectMenu=null;
function readingPosition(){
 const elements=[...document.querySelectorAll('#home,#demos,.project,.lab-card,.related-piece,#inktober,#about,#contact')];
 const visible=elements.filter(el=>{
  const r=(el.querySelector('.inktober-layout')||el).getBoundingClientRect();
  // Garder la cible tant qu’elle reste visible quand le clavier mobile se replie.
  if(el.id===location.hash.slice(1))return r.bottom>105&&r.top<innerHeight-60;
  return r.bottom>innerHeight*.3&&r.top<innerHeight*.7;
 });
 const el=visible.find(node=>node.id===location.hash.slice(1))||visible.sort((a,b)=>Math.abs(a.getBoundingClientRect().top-100)-Math.abs(b.getBoundingClientRect().top-100))[0];
 if(!el)return null;const r=el.getBoundingClientRect();const chapter=el.id==='demos'?el.querySelector('.st-view').dataset.projectAnchor:el.id;
 return {el,chapter,ratio:(100-r.top)/Math.max(1,r.height)};
}
function setAppearance(theme){
 const position=started?readingPosition():null;
 root.dataset.theme=theme;document.body.classList.toggle('paused',motion.paused);
 root.dataset.motion=motion.paused?'paused':'active';
 if(position){const r=position.el.getBoundingClientRect();scrollTo({top:scrollY+r.top+position.ratio*r.height-100,behavior:'instant'});}
}
const manager=createThemeManager({
 apply:setAppearance,
 async load(name,options){
  if(name==='curseurs')return import('./themes/cursors.mjs?v=expo1');
  if(name==='points'){
   const module=await import('./themes/points.mjs?v=kinetic1');const forms=await module.prepare(options.count);
   return {start:settings=>module.start({...settings,forms})};
  }
  throw new Error('Moteur inconnu : '+name);
 },
 report({theme,status:state,error}){
  root.dataset.themeStatus=state;
  status.textContent=state==='loading'?'Chargement du thème '+THEMES[theme].label+'.':state==='ready'?'Thème '+THEMES[theme].label+' activé.':'Le thème n’a pas pu se charger. Le contenu reste accessible.';
  if(error)delete root.dataset.buildBoot;
  if(error)console.error('Chargement du thème',error);
  projectMenu?.refresh();
 }
});
async function choose(theme,{save=true,replay=false}={}){
 if(['points','chrome','dossier'].includes(theme)){
  const id=(started?readingPosition()?.chapter:null)||location.hash.slice(1)||'home';
  location.assign(themeUrl(theme,id));return;
 }
 selected=normalizeTheme(theme);
 const promise=manager.select(selected,{
  reduced:motion.paused,cursorCount:8,idleWhenEmpty:true,frameInterval:24,
  resume:started&&!replay,replay,count:innerWidth<=700?1680:2800
 });
 started=true;
 if(save){try{localStorage.setItem('portfolio-theme',selected);}catch{}const url=new URL(location.href);url.searchParams.set('theme',selected);history.replaceState(null,'',url);}
 await promise;
}
const updateLinks = themeSwitch();
let readingWidth=innerWidth,lastReading=null;
function syncSwitch() {
 if(innerWidth!==readingWidth)return;
 lastReading=readingPosition();
 updateLinks(lastReading?.chapter || location.hash.slice(1) || 'home');
}
// Conserver le projet à l'écran quand la grille change de nombre de colonnes.
// L'ouverture du clavier virtuel ne modifie que la hauteur.
addEventListener('resize',()=>{
 if(innerWidth===readingWidth)return;
 readingWidth=innerWidth;
 const el=lastReading?.el;
 if(el?.isConnected&&el.id!=='home'){
  const target=el.querySelector('.inktober-layout')||el;
  const r=target.getBoundingClientRect();
  if(r.height<=innerHeight-120)target.scrollIntoView({block:'center',behavior:'instant'});
  else{
   const offset=Math.min(Math.max(0,lastReading.ratio*r.height),Math.max(0,r.height-innerHeight+120));
   scrollTo({top:scrollY+r.top+offset-94,behavior:'instant'});
  }
 }
 syncSwitch();
});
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
 const focus=project.matches('.related-piece,a')?project:target.querySelector('h2,h3')||project;
 if(!focus.matches('a'))focus.tabIndex=-1;
 focus.focus({preventScroll:true});
 const block=target.getBoundingClientRect().height>innerHeight-120?'start':'center';
 target.scrollIntoView({block,behavior:motion.paused?'instant':'smooth'});
 requestAnimationFrame(syncSwitch);
});
addEventListener('hashchange',syncSwitch);
addEventListener('studiochange',syncSwitch);
// Laisser le navigateur atteindre le fragment d’entrée sans défiler depuis le haut.
addEventListener('pageshow',()=>requestAnimationFrame(()=>{
 root.dataset.scrollReady='';
 syncSwitch();
}));
syncSwitch();
projectMenu=createPortfolioMenu({
 getState:()=>({theme:selected,paused:motion.paused,reduced:motion.reduced}),
 onTheme:theme=>choose(theme),
 onPause:motion.toggle,
 onReplay(){
  if(motion.paused)return;
  const url=new URL(location.href);
  url.hash='home';history.replaceState(history.state,'',url);
  scrollTo({top:0,behavior:'instant'});
  choose('curseurs',{save:false,replay:true});
 }
});
motion.subscribe(()=>choose(selected,{save:false}));
addEventListener('pagehide',()=>manager.stop());
addEventListener('pageshow',event=>{if(event.persisted)choose(selected,{save:false});});
const requested=new URL(location.href).searchParams.get('theme')||'curseurs';
choose(requested,{save:!['points','chrome','dossier','curseurs'].includes(requested)});
