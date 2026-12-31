// Planche originale de la collection de démonstration de REWIND.
const films = [
  [6,'Drive',2011,'Nuit urbaine','Un pilote de cinéma prend le volant après la tombée de la nuit. Cinq minutes pour repartir, et une règle à respecter.'],
  [7,'Blade Runner 2049',2017,'Science-fiction','Un objet enfoui sous un arbre remet en cause les souvenirs de K. Son enquête le mène des néons de Los Angeles à un désert orange.'],
  [10,'Parasite',2019,'Thriller','Un cours particulier ouvre les portes d’une maison d’architecte. Bientôt, toute une famille en connaît les moindres recoins. Ou presque.'],
  [9,'Whiplash',2014,'Musique','Un batteur rejoint un orchestre de jazz. Entre la salle de répétition et la scène, le tempo imposé par son professeur devient une obsession.'],
  [12,'The Grand Budapest Hotel',2014,'Comédie','Un concierge, un jeune groom et un tableau convoité. Une course à travers la Zubrowka au départ d’un hôtel rose.'],
  [11,'Interstellar',2014,'Espace','La poussière gagne les champs. Un père quitte la Terre tandis que sa fille cherche des réponses dans sa chambre.'],
  [8,'Alien',1979,'Horreur','Le Nostromo interrompt son voyage pour suivre un signal inconnu. À bord, les couloirs paraissent de plus en plus étroits.'],
  [14,'Arrival',2016,'Science-fiction','Une linguiste cherche à comprendre des signes tracés dans la brume. Sa façon de lire le temps commence à changer.'],
];
const chevron=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>`;
const num=i=>String(i+1).padStart(2,'0');
export async function setup(stage,{state,signal}) {
  state.current??=1;
  stage.innerHTML=`<div class="rw-bg"></div><div class="rw-rack">
    ${films.map(([cell,title,year,genre,note],i)=>`<button type="button" class="rw-case" data-rw="${i}" style="--rw-x:${cell%6*20}%;--rw-y:${Math.floor(cell/6)*50}%">
      <span class="rw-hinge" aria-hidden="true">
        <span class="rw-face"><span class="rw-bd">◀◀ &nbsp; REWIND</span><span class="rw-print"></span></span>
        <span class="rw-edge"></span>
        <span class="rw-back"><b>REWIND · ${num(i)}</b><strong>${title}</strong><em>${year} / ${genre}</em><span>${note}</span><i></i></span>
      </span>
    </button>`).join('')}
  </div>
  <div class="rw-tools">
    <button class="st-mini rw-prev" aria-label="Film précédent">${chevron}</button>
    <div role="status" aria-live="polite"></div>
    <button class="st-mini rw-next" aria-label="Film suivant">${chevron}</button>
  </div>`;
  const cases=[...stage.querySelectorAll('.rw-case')];
  const info=stage.querySelector('[role=status]');
  const rack=stage.querySelector('.rw-rack');
  let reversed=false;
  function refresh() {
    const [,title,year,genre,note]=films[state.current];
    info.innerHTML=`<span>${num(state.current)} / ${films.length}</span><strong>${title}</strong><small>${year} · ${genre}</small>`;
    cases.forEach((card,i)=>{
      const half=films.length/2;
      const delta=(i-state.current+films.length+half)%films.length-half;
      const distance=Math.abs(delta);
      card.style.setProperty('--shift',delta);
      card.style.setProperty('--depth',distance);
      card.style.setProperty('--side',Math.sign(delta));
      card.style.zIndex=String(half-distance);
      card.toggleAttribute('data-back',!distance&&reversed);
      card.tabIndex=distance?-1:0;
      card.inert=distance>2;
      if(distance)card.removeAttribute('aria-pressed');
      else card.setAttribute('aria-pressed',String(reversed));
      card.setAttribute('aria-label',distance?'Choisir '+films[i][1]:(reversed?'Afficher la jaquette de ':'Retourner le boîtier de ')+title);
      if(!distance&&reversed)card.setAttribute('aria-description',note);
      else card.removeAttribute('aria-description');
    });
  }
  function select(index,follow=false) {
    reversed=index===state.current&&!reversed;
    state.current=(index+films.length)%films.length;
    refresh();
    if(follow)cases[state.current].focus({preventScroll:true});
  }
  stage.querySelector('.rw-prev').onclick=()=>select(state.current-1);
  stage.querySelector('.rw-next').onclick=()=>select(state.current+1);
  stage.onkeydown=event=>{
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();event.stopPropagation();
    select(state.current+(event.key==='ArrowRight'?1:-1),rack.contains(document.activeElement));
  };
  let start,dragged=false;
  rack.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    start=e.clientX;dragged=false;
    e.target.closest('button')?.setPointerCapture(e.pointerId);
  };
  rack.onpointercancel=()=>{start=null};
  rack.onpointerup=e=>{
    if(start==null)return;
    const dx=e.clientX-start;start=null;
    if(Math.abs(dx)>32){dragged=true;select(state.current+(dx<0?1:-1))}
  };
  cases.forEach((card,i)=>{
    card.onclick=e=>{
      if(!dragged||!e.detail)select(i,true);
      dragged=false;
    };
  });
  refresh();
  const img=new Image();
  img.src=new URL('./rewind/covers.webp',import.meta.url);
  await img.decode();
  if(!signal.aborted)stage.dataset.ready='true';
}
