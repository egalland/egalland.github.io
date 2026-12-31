import panels from './panels.mjs?v=1';
import { motion } from '../motion.mjs?v=nav2';

// Une seule scène active. Les modèles et textures ne bloquent jamais l’accueil.
const scenes = {
  rewind: () => import('./rewind.mjs?v=1'),
  mue: () => import('./robot.mjs?v=1'),
  fracture: () => import('./fracture.mjs?v=1'),
  folio: () => import('./folio.mjs?v=1'),
  vigie: () => import('./vigie.mjs?v=1'),
  sti3d: () => import('./sti3d.mjs?v=1'),
};
const styles = new Map();
function style(name) {
  if (!styles.has(name)) styles.set(name,new Promise((resolve,reject) => {
    const link=document.createElement('link');
    link.rel='stylesheet';
    const version=name==='rewind'?2:1;
    link.href=new URL(name+'.css?v='+version,import.meta.url);
    link.onload=resolve;
    link.onerror=()=>reject(Error('Feuille de style indisponible'));
    document.head.append(link);
  }));
  return styles.get(name);
}

function install(el) {
  const tabs=[...el.querySelectorAll('.st-tabs a')];
  const board=el.querySelector('.st-board');
  const home=!el.classList.contains('st-full');
  let session;
  const memory={};

  async function mount() {
    session?.abort();
    session=new AbortController();
    const {signal}=session;
    const view=board.querySelector('.st-view');
    const name=view.dataset.sceneName;
    const stage=view.querySelector('.st-stage');
    const poster=view.querySelector('.st-poster');
    const state=memory[name]??={};
    try {
      const [scene]=await Promise.all([scenes[name](),style(name)]);
      if(signal.aborted)return;
      const dispose=await scene.setup(stage,{signal,motion,state});
      if(dispose) {
        if(signal.aborted){dispose();return;}
        signal.addEventListener('abort',dispose,{once:true});
      }
      if(signal.aborted)return;
      poster.hidden=true;
      view.dataset.playing='true';
    } catch (error) {
      if(signal.aborted)return;
      console.warn('Aperçu statique de '+name,error.message);
      stage.replaceChildren();
      const retry=document.createElement('button');
      retry.type='button';
      retry.className='st-retry';
      retry.textContent='Relancer la démo';
      retry.onclick=()=>{styles.delete(name);retry.remove();mount()};
      view.append(retry);
    }
  }

  if (home) {
    const observer=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting)return;
      observer.disconnect();
      mount();
    },{rootMargin:'380px 0px'});
    observer.observe(el);
    const status=document.createElement('span');
    status.className='st-sr';status.setAttribute('role','status');
    el.append(status);
    const pick=tab=>{
      if(tab.hasAttribute('aria-current'))return;
      observer.disconnect();
      session?.abort();
      for(const item of tabs)item.removeAttribute('aria-current');
      tab.setAttribute('aria-current','true');
      // Les deux blocs de construction restent attachés aux curseurs sur l’accueil.
      const next=document.createElement('div');
      next.innerHTML=panels[tab.dataset.exhibit];
      const caption=board.querySelector('.st-caption');
      caption.replaceChildren(...next.querySelector('.st-caption').childNodes);
      const view=board.querySelector('.st-view'),replacement=next.querySelector('.st-view');
      delete view.dataset.playing;
      view.dataset.sceneName=replacement.dataset.sceneName;
      view.dataset.projectAnchor=replacement.dataset.projectAnchor;
      view.setAttribute('aria-label',replacement.getAttribute('aria-label'));
      view.replaceChildren(...replacement.childNodes);
      el.dispatchEvent(new Event('studiochange',{bubbles:true}));
      status.textContent=tab.textContent+' · '+board.querySelector('.st-summary').textContent;
      mount();
    };
    tabs.forEach((tab,i)=>{
      tab.addEventListener('click',event=>{
        if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.button!==0)return;
        event.preventDefault();
        pick(tab);
      });
      tab.addEventListener('keydown',event=>{
        const target={ArrowRight:i+1,ArrowLeft:i-1,Home:0,End:tabs.length-1}[event.key];
        if(target===undefined)return;
        event.preventDefault();
        const next=tabs[(target+tabs.length)%tabs.length];
        next.focus({preventScroll:true});
        pick(next);
      });
    });
  } else {
    // Conserver uniquement l’identité de la vue, jamais ses autres paramètres.
    const from=document.referrer ? new URL(document.referrer) : null;
    const candidate=new URL(location.href).searchParams.get('vue') ||
      (from?.origin===location.origin && from.searchParams.get('theme'));
    if(['points','chrome','dossier'].includes(candidate)){
      for(const link of document.querySelectorAll('.st-top a, .st-tabs a')){
        const url=new URL(link.href);
        url.searchParams.set(link.closest('.st-top')?'theme':'vue',candidate);
        link.href=url;
      }
    }
    mount();
  }
}
document.querySelectorAll('.studio').forEach(install);
