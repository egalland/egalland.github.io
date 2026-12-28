const panel=document.getElementById('work-index');
const q=selector=>panel.querySelector(selector);
const all=selector=>Array.from(panel.querySelectorAll(selector));
const search=q('input'), list=q('.work-scroll'), spatial=q('[data-spatial]');
const categories=all('[data-family]');
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim();
const groups=all('[data-group]').map(section=>({
 section, key:section.dataset.group,
 cards:[...section.querySelectorAll('.work-item')].map(card=>({
  card, words:normalize([section.querySelector('h3').textContent,card.querySelector('h4').textContent,card.querySelector('p').textContent,card.querySelector('small').textContent].join(' '))
 }))
}));
let family='tous', in3D=false;

function update(){
 const parts=normalize(search.value).split(' ');
 let count=0;
 for(const {section,key,cards} of groups){
  let visible=0;
  for(const {card,words} of cards){
   const match=(family==='tous'||key===family)&&(!in3D||card.dataset.space==='true')&&parts.every(word=>words.includes(word));
   card.hidden=!match;
   if(match)visible++;
  }
  section.hidden=!visible;
  section.classList.toggle('work-single',visible===1);
  count+=visible;
 }
 for(const button of categories)button.setAttribute('aria-pressed',String(family===button.dataset.family));
 spatial.setAttribute('aria-pressed',String(in3D));
 q('#work-count').textContent=count;
 q('.work-empty').hidden=!!count;
 list.scrollTop=0;
}

function setFamily(key){
 family=categories.some(b=>b.dataset.family===key)?key:'tous';
 update();
 const active=q('[data-family][aria-pressed="true"]');
 if(matchMedia('(max-width: 860px)').matches)active.scrollIntoView({block:'nearest',inline:'nearest'});
}
function writeLocation(push=false){
 const url=new URL(location.href);
 if(panel.open)url.searchParams.set('projets',family);
 else url.searchParams.delete('projets');
 if(push)history.pushState({...history.state,workIndex:true},'',url);
 else history.replaceState(history.state,'',url);
}
function show(key){
 if(!panel.open){
  search.value='';
  in3D=false;
  panel.showModal();
 }
 setFamily(key);
}

for(const launcher of document.querySelectorAll('.work-launch, [data-collection]')){
 const key=launcher.dataset.collection||'tous';
 const url=new URL(location.href);
 url.searchParams.set('projets',key);
 launcher.href=url;
 launcher.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  show(key);
  writeLocation(true);
 });
}
for(const button of categories){
 button.addEventListener('click',()=>{
  setFamily(button.dataset.family);
  writeLocation();
 });
}
search.addEventListener('input',update);
spatial.addEventListener('click',()=>{in3D=!in3D;update()});
q('.work-empty button').addEventListener('click',()=>{
 search.value='';in3D=false;setFamily('tous');writeLocation();search.focus();
});
function dismiss(){
 panel.close();
 if(history.state?.workIndex)history.back();
 else writeLocation();
}
q('.work-close').addEventListener('click',dismiss);
panel.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
panel.addEventListener('click',e=>{
 if(e.target!==panel)return;
 const b=panel.getBoundingClientRect();
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dismiss();
});
// Les scènes animées ne doivent pas intercepter le défilement et les touches de la galerie.
for(const type of ['wheel','touchstart','touchmove','touchend','keydown','pointerdown','pointermove','contextmenu']){
 panel.addEventListener(type,e=>e.stopPropagation());
}
function syncLocation(){
 const key=new URL(location.href).searchParams.get('projets');
 if(key!==null)show(key);
 else if(panel.open)panel.close();
}
addEventListener('popstate',syncLocation);
syncLocation();
