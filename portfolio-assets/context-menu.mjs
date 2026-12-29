export const QUICK_DESTINATIONS=['kikalmo','market-plus','maison','bodyos','pills','atelier','inktober','about'];
export function preservesNativeMenu(target,{shiftKey=false,selection=''}={}){
 return shiftKey||Boolean(selection.trim())||Boolean(target?.closest?.('a,button,input,textarea,select,summary,[contenteditable],dialog,#portfolio-menu'));
}

/** A compact pointer context menu, anchored to the click without a modal backdrop. */
export function createPortfolioMenu({getState,onTheme,onPause,onReplay}){
 const abort=new AbortController(),on=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
 const menu=document.createElement('div');menu.id='portfolio-menu';menu.setAttribute('popover','auto');menu.setAttribute('role','region');menu.setAttribute('aria-label','Outils de navigation');
 menu.innerHTML='<div class="pointer-menu-heading"><svg viewBox="0 0 28 32" aria-hidden="true"><path d="M2 2L7 27L13 19L23 18Z"/></svg><span>Parcours</span><button type="button" class="find-open" aria-label="Rechercher" title="Rechercher (Ctrl + K)" aria-haspopup="dialog" aria-controls="finder" aria-keyshortcuts="Control+k Meta+k"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5"/></svg><span>Rechercher</span></button><button type="button" class="close-menu" aria-label="Fermer la navigation">×</button></div><nav class="pointer-menu-list" aria-label="Projets et pratiques"><a class="pointer-home" href="#home"><span>Accueil</span><small>↑</small></a></nav><button type="button" class="menu-replay"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.4 7M3 4v7h7"/></svg>Rejouer la construction</button><div class="pointer-menu-footer"><button type="button" data-open-points>Points ↗</button><button type="button" data-open-chrome>Chrome ↗</button><button type="button" data-open-dossier>Tour ↗</button><button type="button" class="menu-motion"></button></div>';
 const map=menu.querySelector('.pointer-menu-list');
 QUICK_DESTINATIONS.forEach((id,i)=>{
  const target=document.getElementById(id);if(!target)return;
  const link=document.createElement('a');link.className='pointer-menu-item';link.href='#'+id;link.dataset.destination=id;
  const number=document.createElement('small');number.textContent=String(i+1).padStart(2,'0');
  const label=document.createElement('span');label.textContent=id==='kikalmo'?'Jeux · Kikalmo':id==='atelier'?'L’atelier':id==='inktober'?'Inktober':id==='about'?'Pratiques':target.querySelector('h3').textContent;
  link.append(number,label);const arrow=document.createElement('i');arrow.textContent='↵';arrow.setAttribute('aria-hidden','true');link.append(arrow);map.append(link);
 });
 const replay=menu.querySelector('.menu-replay');
 const motion=menu.querySelector('.menu-motion'),explorer=document.querySelector('#explore-trigger');
 document.body.append(menu);
 function refresh(){
  const state=getState();motion.textContent=state.reduced?'Mouvements réduits':state.paused?'▷ Animer':'Ⅱ Pause';motion.disabled=state.reduced;motion.setAttribute('aria-pressed',String(state.paused));
  menu.dataset.paused=String(state.paused);
  replay.hidden=state.paused||!onReplay;
  const current=QUICK_DESTINATIONS.filter(id=>document.getElementById(id)?.getBoundingClientRect().top<=innerHeight*.4).at(-1);
  for(const link of map.querySelectorAll('[data-destination]')){if(link.dataset.destination===current)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}
 }
 const isOpen=()=>menu.matches(':popover-open');
 function close(){if(isOpen())menu.hidePopover();}
 function open(x=innerWidth/2,y=innerHeight/2){
  if(document.querySelector('dialog[open]'))return;
  refresh();
  if(!isOpen())menu.showPopover();
  const r=menu.getBoundingClientRect();menu.style.left=Math.max(12,Math.min(innerWidth-r.width-12,x+10))+'px';menu.style.top=Math.max(12,Math.min(innerHeight-r.height-12,y+8))+'px';
 }
 on(explorer,'click',event=>{
  event.preventDefault();
  if(isOpen()){close();return}
  const r=explorer.getBoundingClientRect();
  open(r.left,r.bottom);
  if(event.detail===0)(map.querySelector('[aria-current]')||map.querySelector('a')).focus();
 });
 on(menu.querySelector('.close-menu'),'click',close);
 on(menu,'toggle',()=>explorer.setAttribute('aria-expanded',String(isOpen())));
 on(menu.querySelector('[data-open-points]'),'click',()=>{close();onTheme('points');});
 on(menu.querySelector('[data-open-chrome]'),'click',()=>{close();onTheme('chrome');});
 on(menu.querySelector('[data-open-dossier]'),'click',()=>{close();onTheme('dossier');});
 on(replay,'click',()=>{close();explorer.focus({preventScroll:true});onReplay();});
 on(motion,'click',()=>{onPause();refresh();});
 on(menu,'click',e=>{
  const link=e.target.closest('a');if(!link)return;
  e.preventDefault();const hash=link.getAttribute('href'),target=document.getElementById(hash.slice(1));close();
  if(target){target.tabIndex=-1;target.focus({preventScroll:true});target.scrollIntoView({block:'start',behavior:getState().paused?'instant':'smooth'});}
  const url=new URL(location.href);url.hash=hash;history.replaceState(null,'',url);
 });
 on(menu,'keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();close();explorer.focus({preventScroll:true});return}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  const links=[...map.querySelectorAll('a')],index=links.indexOf(document.activeElement);
  const next=e.key==='Home'?0:e.key==='End'?links.length-1:(index+(e.key==='ArrowDown'?1:-1)+links.length)%links.length;
  e.preventDefault();links[next].focus();
 });
 on(document,'contextmenu',e=>{if(preservesNativeMenu(e.target,{shiftKey:e.shiftKey,selection:window.getSelection()?.toString()||''}))return;e.preventDefault();open(e.clientX,e.clientY);});
 on(document,'keydown',e=>{if(e.key!=='ContextMenu'&&!(e.key==='F10'&&e.shiftKey))return;if(preservesNativeMenu(e.target,{selection:window.getSelection()?.toString()||''}))return;e.preventDefault();open();menu.querySelector('a').focus();});
 on(window,'resize',()=>{if(isOpen())open();});on(window,'scroll',close);on(window,'pagehide',close);refresh();
 return {refresh,close,destroy(){abort.abort();close();menu.remove();}};
}
