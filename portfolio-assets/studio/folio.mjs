// Quatre exemples fictifs de l’édition de démonstration de Folio.
// Seuls les signets explicitement actionnés sont partagés avec la démo complète.
const items=[
  ['example0','Prisme','Design interactif','prisme'],
  ['example1','Coulisses','Projection','coulisses'],
  ['example2','Strates de papier','Papeterie','strates'],
  ['example4','Ondes','Données','ondes'],
];
const storage='eg-folio-demo-v1:prefs';
function read(){
  try{return JSON.parse(localStorage.getItem(storage))||{}}catch{return {}}
}
export function setup(stage,{state,signal}){
  const prefs=read();
  state.keys??=new Set(items.filter(([id])=>prefs[id]?.star).map(([id])=>id));
  const picks=state.keys;
  stage.innerHTML=`<div class="fo-desk">
    <div class="fo-head"><strong>Quatre projets</strong>
      <button class="fo-open" aria-pressed="false">Ma sélection <span>0</span></button></div>
    <div class="fo-grid">${items.map(([id,name,category,file])=>`<button class="fo-card" data-sample="${id}">
        <span class="fo-img"><img src="/portfolio-assets/studio/folio/${file}.svg" alt="" draggable="false">
        <span class="fo-bookmark"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M5 4a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v17l-7-5-7 5z"/></svg></span></span>
        <span class="fo-caption"><strong>${name}</strong><small>${category}</small></span>
      </button>`).join('')}</div>
    <div class="st-sr" role="status"></div>
  </div>`;
  const toggle=stage.querySelector('.fo-open'),grid=stage.querySelector('.fo-grid');
  const cards=[...grid.children],live=stage.querySelector('[role=status]');
  let active=false;
  function show(){
    if(!picks.size)active=false;
    const n=picks.size;
    stage.querySelector('.fo-head strong').textContent=active?'Ma sélection':'Quatre projets';
    toggle.innerHTML=active?'Tout voir ↩':`Ma sélection <span>${n}</span>`;
    toggle.setAttribute('aria-pressed',String(active));
    toggle.disabled=!n;
    grid.dataset.size=active?n:items.length;
    cards.forEach((card,i)=>{
      const [id,name]=items[i],on=picks.has(id);
      card.hidden=active&&!on;
      card.setAttribute('aria-pressed',String(on));
      card.setAttribute('aria-label',(on?'Retirer ':'Ajouter ')+name+(on?' de la sélection':' à la sélection'));
    });
  }
  toggle.onclick=()=>{active=!active;show()};
  cards.forEach((card,i)=>card.onclick=()=>{
    const [id,name]=items[i];
    const value=!picks.has(id);
    if(value)picks.add(id);else picks.delete(id);
    const current=read();
    try{
      current[id]={...current[id],star:value};
      localStorage.setItem(storage,JSON.stringify(current));
    }catch{/* Le tri reste disponible sans stockage. */}
    show();
    if(card.hidden)toggle.focus({preventScroll:true});
    live.textContent=name+(value?' ajouté. ':' retiré. ')+picks.size+(picks.size===1?' projet sélectionné.':' projets sélectionnés.');
  });
  const sync=()=>{
    const current=read();
    for(const [id] of items)if(current[id]?.star)picks.add(id);else picks.delete(id);
    show();
  };
  window.addEventListener('pageshow',e=>{if(e.persisted)sync()},{signal});
  window.addEventListener('storage',e=>{if(e.key===storage)sync()},{signal});
  show();
}
