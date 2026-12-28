// Une seule préférence pour les quatre parcours. Le réglage du système reste prioritaire.
const media=matchMedia('(prefers-reduced-motion: reduce)');
const storageKey='redline-lab-motion';
const button=document.querySelector('[data-motion-switch]');
const listeners=new Set();
let userPaused=false;
function read(){
 try{
  const stored=localStorage.getItem(storageKey);
  userPaused=stored===null?sessionStorage.getItem('chrome-motion')==='off':stored==='paused';
 }catch{}
}
function sync(){
 const paused=motion.paused;
 document.documentElement.dataset.motion=paused?'paused':'active';
 if(button){
  const label=media.matches?'Animations réduites selon les préférences du système':paused?'Reprendre les animations':'Mettre les animations en pause';
  button.disabled=media.matches;
  button.title=label;
  button.setAttribute('aria-label',label);
  button.setAttribute('aria-pressed',String(paused));
 }
 for(const listener of listeners)listener(paused);
}
export const motion={
 get reduced(){return media.matches},
 get paused(){return media.matches||userPaused},
 subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener)},
 toggle(){
  if(media.matches)return;
  userPaused=!userPaused;
  try{localStorage.setItem(storageKey,userPaused?'paused':'active')}catch{}
  sync();
 }
};
button?.addEventListener('click',motion.toggle);
media.addEventListener('change',sync);
addEventListener('storage',e=>{if(e.key===storageKey||e.key===null){read();sync()}});
addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 const before=motion.paused;
 read();
 if(before!==motion.paused)sync();
});
read();
sync();
