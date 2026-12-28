import catalogue from './selection-data.mjs';

// La recherche déplace la lecture dans le parcours en cours.
const form=document.querySelector('.project-finder');
const input=form.querySelector('input'),space=form.querySelector('.find-space');
const count=form.querySelector('.find-matches');
const previous=form.querySelector('.find-prev'),next=form.querySelector('.find-next');
const clean=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const index=catalogue.map(item=>({
 item,
 titles:[item.title,item.short,item.id].map(clean),
 all:clean([item.title,item.short,item.id,item.family,item.summary,...item.tags].join(' '))
}));
let matches=[],at=-1;
function status(){
 count.textContent=matches.length?(at<0?String(matches.length):(at+1)+'/'+matches.length):'Aucun';
 previous.disabled=next.disabled=!matches.length;
}
function find(){
 const query=clean(input.value),tokens=query.split(' ');
 const three=space.getAttribute('aria-pressed')==='true';
 const rank=entry=>!query?0:entry.titles.includes(query)?0:entry.titles.some(title=>title.startsWith(query))?1:
  entry.titles.some(title=>title.includes(query))?2:3;
 matches=index.filter(({item,all})=>(!three||item.tags.includes('3D'))&&tokens.every(token=>all.includes(token)))
  .sort((a,b)=>rank(a)-rank(b)).map(e=>e.item);
 at=-1;
 status();
}
function jump(step){
 if(!matches.length)return;
 at=at<0?(step>0?0:matches.length-1):(at+step+matches.length)%matches.length;
 const {anchor}=matches[at];
 status();
 const handled=!window.dispatchEvent(new CustomEvent('findproject',{cancelable:true,detail:anchor}));
 if(!handled){
  if(location.hash!=='#'+anchor)location.hash=anchor;
  else window.dispatchEvent(new HashChangeEvent('hashchange'));
 }
}
form.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(e.key==='Escape'){e.preventDefault();input.value='';space.setAttribute('aria-pressed','false');find();e.target.blur()}
 if(e.target===input&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();jump(e.key==='ArrowDown'?1:-1)}
});
input.addEventListener('input',find);
form.addEventListener('submit',e=>{e.preventDefault();jump(1)});
space.addEventListener('click',()=>{
 space.setAttribute('aria-pressed',String(space.getAttribute('aria-pressed')!=='true'));
 find();jump(1);
});
previous.addEventListener('click',()=>jump(-1));
find();
