// Exemples inventés, sans requête vers un employeur ou un service de veille.
const jobs=[
  {name:'Designer produit',short:'Design',field:'Studio de création',contract:'CDI',status:'Modifiée',
   history:[['04 juin','Offre publiée'],['06 juin','Portfolio demandé'],['12 juin','Deux jours à distance ajoutés']]},
  {name:'Analyste de données',short:'Analyse',field:'Équipe études',contract:'CDD',status:'En ligne',
   history:[['08 juin','Mission de six mois publiée'],['11 juin','Compétence SQL précisée'],['13 juin','Offre toujours en ligne']]},
  {name:'Développeur web',short:'Web',field:'Service numérique',contract:'CDI',status:'Clôturée',
   history:[['02 juin','Offre publiée'],['05 juin','Télétravail précisé'],['10 juin','Candidatures closes']]},
];
const star=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="m12 2 3.1 6.4 6.9 1-5 4.9 1.2 6.9-6.2-3.3-6.2 3.3L7 14.3 2 9.4l6.9-1z"/></svg>`;
const marks=[
  'M12 2 2 12l10 10 10-10zM12 2v20M2 12h20',
  'M3 19V9m6 10V4m6 15v-7m6 7V6',
  'm8 6-6 6 6 6m8-12 6 6-6 6m-2-15-4 18'
];
export function setup(stage,{state}){
  state.favs??=new Set();
  state.index??=0;
  stage.innerHTML=`<div class="vi-head">
    <strong>Suivi des offres</strong><span>Démo</span>
    <div>${star}<span role="status"></span></div>
  </div>
  <div class="vi-work">
    <div class="vi-list" role="group" aria-label="Offres fictives">${jobs.map((j,i)=>`<button data-job="${i}" aria-label="${j.name} · ${j.status}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${marks[i]}"/></svg>
      <span><b>${j.short}</b><small>${j.status}</small></span></button>`).join('')}</div>
    <div class="vi-detail">
      <div class="vi-record" aria-live="polite"></div>
      <button class="vi-save">${star}<span></span></button>
    </div>
  </div>`;
  const tabs=[...stage.querySelectorAll('[data-job]')];
  const info=stage.querySelector('.vi-record'),save=stage.querySelector('.vi-save');
  function saved(){
    tabs.forEach((tab,i)=>tab.toggleAttribute('data-saved',state.favs.has(i)));
    const n=state.favs.size;
    const fav=state.favs.has(state.index);
    save.setAttribute('aria-pressed',String(fav));
    save.querySelector('span').textContent=fav?'Retirer des favoris':'Ajouter aux favoris';
    stage.querySelector('[role=status]').textContent=n+(n===1?' favori':' favoris');
  }
  function show(index){
    state.index=index;
    tabs.forEach((tab,i)=>tab.setAttribute('aria-pressed',String(index===i)));
    const job=jobs[index];
    info.innerHTML=`<div><small>${job.field} · ${job.contract}</small>
      <strong>${job.name}</strong></div>
      <ol>${job.history.map(([date,event])=>`<li><span>${date}</span><b>${event}</b></li>`).join('')}</ol>`;
    saved();
  }
  tabs.forEach((btn,i)=>btn.onclick=()=>show(i));
  save.onclick=()=>{
    if(state.favs.has(state.index))state.favs.delete(state.index);
    else state.favs.add(state.index);
    saved();
  };
  show(state.index);
}
