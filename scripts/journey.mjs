import {catalogue} from './selection.mjs';
import {PROJECT_GROUPS} from '../points/motion-core.mjs';

const escape = s => String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const projects = new Map(catalogue.map(item => [item.anchor,item]));
export const extraCovers = Object.fromEntries(['pills','livre','redim'].map(id=>[id,'/portfolio-assets/selection/'+id+'.svg']));
const special = {
 home: ['Accueil'], chrome: ['Accueil'], 'kikalmo-personnage': ['Avatars','/portfolio-assets/selection/kikalmo-avatar.webp'],
 'kikalmo-interface': ['Salons'], 'market-interface': ['Point marché'],
 'maison-reseaux': ['Tableau 3D',projects.get('tableau').cover],
 'bodyos-tendance': ['Progression'], about: ['Savoir-faire'], contact: ['GitHub']
};
const icons = {
 'kikalmo-interface': 'M3 4H21V17H11L6 21V17H3Z M7 9H17M7 12H13',
 'market-interface': 'M3 4V20H21M6 14L11 9L15 12L21 5M16 5H21V10',
 'bodyos-tendance':'M2 12H7L10 3L14 20L17 12H22',
 about:'M3 7H21V20H3ZM8 7V4H16V7M3 12Q12 16 21 12M12 13V16',
 contact:'M8 6L2 12L8 18M16 6L22 12L16 18M14 3L10 21'
};
const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
const num = n => String(n).padStart(2,'0');
const arrow = (id,label,d) => `<button type="button" class="journey-step" id="${id}" aria-label="${label}">${svg(d)}</button>`;

// Les deux parcours ont les mêmes rubriques, mais pas le même nombre de vues.
export function journeyHtml(items,chrome=false) {
 const groups=[{id:items[0].id,label:'Accueil'},...PROJECT_GROUPS,{id:'contact',label:'Contact'}];
 const starts=groups.map(g=>items.findIndex(item=>item.id===g.id));
 if(starts.some((n,i)=>n<0||i>0&&n<=starts[i-1]))throw Error('Ordre des rubriques incorrect');
 if(!chrome&&PROJECT_GROUPS.some(({count},i)=>starts[i+2]-starts[i+1]!==count))throw Error('Tableaux manquants dans le parcours Points');
 const categories=groups.map(({id,label},i)=>`<a href="#${id}"${i&&i<groups.length-1?' data-project="'+(i-1)+'"':''} data-start="${starts[i]}">${escape(label)}</a>`).join('');
 const cards=items.map(({id,title,full},i)=>{
  const p=projects.get(id);
  const label=special[id]?.[0]||p?.short||title;
  const name=full||p?.title||title;
  const cover=special[id]?.[1]||p?.cover||extraCovers[id];
  const image=cover?`<img src="${escape(cover)}" alt="" loading="lazy" decoding="async">`:icons[id]?svg(icons[id]):'eg.';
  return `<a href="#${id}" data-frame="${i}" data-part="${starts.findLastIndex(n=>n<=i)}" title="${escape(name)}" aria-label="${i+1} sur ${items.length} · ${escape(name)}"><span class="journey-pic" aria-hidden="true" data-icon="${id}">${image}</span><span>${escape(label)}</span></a>`;
 }).join('\n   ');
 const rail=chrome?`<div class="rail-control"><div class="rail-scale" aria-hidden="true"><div class="rail-notches"></div><i class="rail-carriage"></i></div><div class="rail-tip" aria-hidden="true" hidden><canvas width="76" height="56"></canvas><span></span></div><input id="rail" type="range" min="0" max="0" value="0" aria-label="Position dans le parcours"></div>`:'';
 const counter=`<span class="journey-position" aria-hidden="true"><strong id="${chrome?'count':'currentFrame'}">01</strong> / <span id="total">${num(items.length)}</span></span>`;
 return `<footer class="journey" data-kind="${chrome?'chrome':'points'}">
 <div class="journey-overview">
  <button type="button" class="journey-all" aria-label="Sommaire" title="Sommaire" aria-controls="journey-index" aria-haspopup="dialog">${svg('M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z')}<span>Sommaire</span></button>
  <nav class="journey-groups" aria-label="Rubriques">${categories}</nav>
  ${counter}${chrome?'<button class="guide" id="guide" type="button" aria-label="Mode d’emploi" title="Mode d’emploi"><span aria-hidden="true">?</span></button>':''}
 </div>
${rail}
 <div class="journey-shelf">
  ${arrow(chrome?'prev':'previousFrame',chrome?'Maillon précédent':'Tableau précédent','M20 12H4M11 5L4 12L11 19')}
  <nav class="journey-frames" aria-label="${chrome?'Maillons':'Tableaux'} du portfolio">
   ${cards}
  </nav>
  ${arrow(chrome?'next':'nextFrame',chrome?'Maillon suivant':'Tableau suivant','M4 12H20M13 5L20 12L13 19')}
 </div>
 <dialog id="journey-index" aria-labelledby="journey-title">
  <div class="journey-heading"><h2 id="journey-title">Sommaire</h2><button type="button" aria-label="Fermer le sommaire">${svg('M5 5L19 19M5 19L19 5')}</button></div>
  <nav class="journey-list" aria-label="Toutes les étapes"><div class="journey-sections"></div></nav>
 </dialog>
</footer>`;
}
