import {searchProjects} from './project-search.mjs?v=nav2';

// La recherche déplace la lecture dans le parcours en cours.
const form=document.querySelector('.project-finder');
const input=form.querySelector('input'),space=form.querySelector('.find-space');
const count=form.querySelector('.find-matches');
const previous=form.querySelector('.find-prev'),next=form.querySelector('.find-next');
let matches=[],at=-1;
function status(){
 count.textContent=matches.length?(at<0?String(matches.length):(at+1)+'/'+matches.length):'Aucun';
 previous.disabled=next.disabled=!matches.length;
}
function find(){
 matches=searchProjects(input.value,space.getAttribute('aria-pressed')==='true');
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
  // Une navigation native vers un fragment enlèverait le focus de la recherche.
  const oldURL=location.href;
  if(location.hash!=='#'+anchor)history.pushState(null,'','#'+anchor);
  window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));
 }
}
function close(){
 input.value='';space.setAttribute('aria-pressed','false');find();
 document.activeElement?.blur();
}
form.querySelector('.find-close').addEventListener('click',close);
// Dans Safari, toucher un bouton retire le focus du champ avant le clic.
// Garder le formulaire déployé jusqu'à la fin de l'interaction.
function keepSearchOpen(event){
 if(event.target.closest('button')&&form.matches(':focus-within'))event.preventDefault();
}
form.addEventListener('mousedown',keepSearchOpen);
form.addEventListener('keydown',e=>{
 e.stopPropagation();
 if(e.key==='Escape'){e.preventDefault();close()}
 if(e.target===input&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();jump(e.key==='ArrowDown'?1:-1)}
});
input.addEventListener('input',find);
form.addEventListener('submit',e=>{e.preventDefault();jump(1)});
space.addEventListener('click',()=>{
 space.setAttribute('aria-pressed',String(space.getAttribute('aria-pressed')!=='true'));
 find();
 if(space.getAttribute('aria-pressed')==='true')jump(1);
});
previous.addEventListener('click',()=>jump(-1));
find();
