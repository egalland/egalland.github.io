import {searchProjects} from './project-search.mjs?v=games1';

// La recherche reste dans Parcours. Les résultats suivent le thème actif.
const finder=document.querySelector('#finder');
const input=finder.querySelector('input');
const results=finder.querySelector('.find-results');
const status=finder.querySelector('.find-status');
const pathButton=document.querySelector('.bar-path');
let matches=[],opener;

function openFinder(){
 if(finder.open||document.querySelector('dialog[open]'))return;
 const menu=document.querySelector(':popover-open,.lift[data-console="expanded"] .lift-console');
 opener=menu?pathButton:document.activeElement;
 if(menu)menu.querySelector('.close-menu,.core-close,.console-close')?.click();
 finder.showModal();
 input.focus({preventScroll:true});
}
function list(){
 const text=input.value.trim();
 matches=/[\p{L}\p{N}]/u.test(text)?searchProjects(text):[];
 const rows=matches.map(project=>{
  const button=document.createElement('button');
  button.type='button';
  const name=document.createElement('span'),family=document.createElement('small');
  name.textContent=project.title;
  family.textContent=project.family;
  button.append(name,family);
  button.addEventListener('click',()=>go(project));
  return button;
 });
 results.replaceChildren(...rows);
 results.scrollTop=0;
 status.textContent=!text?'':matches.length?'':'Aucun résultat';
}
function go({anchor}){
 opener=null;
 finder.close();
 const handled=!window.dispatchEvent(new CustomEvent('findproject',{cancelable:true,detail:anchor}));
 if(!handled){
  const oldURL=location.href;
  if(location.hash!=='#'+anchor)history.pushState(null,'','#'+anchor);
  window.dispatchEvent(new HashChangeEvent('hashchange',{oldURL,newURL:location.href}));
 }
}

document.addEventListener('click',event=>{
 if(event.target.closest('.find-open'))openFinder();
});
document.addEventListener('keydown',event=>{
 if(event.defaultPrevented||event.isComposing||event.altKey)return;
 if(event.target.closest('input,textarea,select,[contenteditable="true"]'))return;
 // La barre oblique s’obtient avec Maj sur un clavier AZERTY.
 const shortcut=event.ctrlKey||event.metaKey;
 if(shortcut?!event.shiftKey&&event.key.toLowerCase()==='k':event.key==='/'){
  event.preventDefault();
  openFinder();
 }
});
finder.querySelector('.find-close').addEventListener('click',()=>finder.close());
finder.addEventListener('click',event=>{
 if(event.target!==finder)return;
 const r=finder.getBoundingClientRect();
 if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)finder.close();
});
finder.addEventListener('close',()=>{
 input.value='';
 list();
 if(opener?.isConnected)opener.focus({preventScroll:true});
});
finder.addEventListener('keydown',event=>{
 event.stopPropagation();
 if(event.key==='Escape'){
  event.preventDefault();
  finder.close();
 }else if(['ArrowDown','ArrowUp'].includes(event.key)&&matches.length){
  event.preventDefault();
  const rows=[input,...results.children];
  const current=Math.max(0,rows.indexOf(document.activeElement));
  rows[(current+(event.key==='ArrowDown'?1:-1)+rows.length)%rows.length].focus();
 }
});
finder.querySelector('form').addEventListener('submit',event=>{
 event.preventDefault();
 if(matches.length)go(matches[0]);
});
input.addEventListener('input',list);
