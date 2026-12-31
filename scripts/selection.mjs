import fs from 'node:fs';

const families=JSON.parse(fs.readFileSync(new URL('../portfolio/selection.json',import.meta.url),'utf8'));
const esc=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={
 swords:'M4 3l3 1 12 12-3 3L4 7zM14 20l6-6m-2 4 3 3M14 8l4-4 3-1-1 4-4 4M9 14l-4 4m-2 3 3-3m-2-4 6 6',
 robot:'M6 4h12l3 5v6l-4 4H7l-4-4V9ZM3 10h18M8 14h1m6 0h1M9 22h6M9 7h6',
 radar:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9m-8 9a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 rewind:'M2 12l9-7v14zM12 12l9-7v14z',
 shards:'M3 4l9-2-4 10zM15 3l6 4-9 5zM4 9l5 8-6 4zM21 11l-10 5 5 6z',
 folio:'M4 7h16v13H4zM7 4h10M4 11h16m-8 0v9',
 gem:'M8 3h8l6 7-10 11L2 10zM2 10h20M12 21 8 10l4-7 4 7-4 11',
 bomb:'M14 6 18 2l4 4-4 4M16 8a8 8 0 1 1-4-2M6 14a4 4 0 0 1 4-4M2 3l2 2M8 2v1M2 9h1',
 coin:"M12 2a10 10 0 1 1-10 10A10 10 0 0 1 12 2zM12 6l5 6-5 6-5-6z",
 alien:"M3 11Q3 3 12 3T21 11Q21 17 12 22Q3 17 3 11zM6 10l4 4Q6 14 6 10zM18 10l-4 4Q18 14 18 10zM11 17h2",
 seats:"M3 12V6q0-2 2-2h4q2 0 2 2v6m2 0V6q0-2 2-2h4q2 0 2 2v6M1 11v7h22v-7M6 18v3m12-3v3M5 14h4m6 0h4M12 12v6",
 printer:"M4 19V3h16v16M4 6h16M9 6v5l3 2 3-2V6M2 21h20M7 18h10M9 15h6",
 label:"M3 3h10l9 9-10 10-9-9zM8 6a2 2 0 1 0 0 4 2 2 0 1 0 0-4z",
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5',
 close:'M5 5l14 14M19 5L5 19',
 game:'M8 5h8q3 0 4 4l1.5 7q.5 5-3 3l-4-4h-5l-4 4q-3.5 2-3-3L4 9q1-4 4-4zM6 10h4M8 8v4M15 11h.2M17 9h.2',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4M7 12h10',
 box:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
 layers:'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
 sheet:'M3 4h18v16H3zM3 9h18M3 14.5h18M9 9v11M15 9v11',
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17M15 5v17',
 pulse:'M2 12h5l3-9 4 18 3-9h5',
 spark:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 3zM19 2v6M16 5h6',
 screen:'M2 4h20v13H2zM8 21h8M12 17v4M10 8l5 2.5L10 13z',
 ruler:'M4 20h17M4 20V3M7 4l13 13H7zM9 20v-1M13 20v-1M17 20v-1',
 home:'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
 panel:'M3 3h18v18H3zM3 12h18M8 3v18M16 3v18M11 7h2M11 16h2',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0zM12 6v6l4 2',
 files:'M9 2h8l4 4v12H9zM3 6v16h13M16 2v5h5M12 10h6M12 14h4',
 check:'M21 11v9H3V3h13M8 11l4 4 10-12',
 bars:'M3 3v18h18M8 17v-6M13 17V5M18 17V8',
 link:'M8 10l-4 4a4.25 4.25 0 0 0 6 6l4-4M16 14l4-4a4.25 4.25 0 0 0-6-6l-4 4M8 16l8-8',
 sliders:'M3 6h4m4 0h10M3 12h11m4 0h3M3 18h4m4 0h10M7 4h4v4H7zM14 10h4v4h-4zM7 16h4v4H7z',
 mail:'M2 5h20v14H2zM2 6l10 7L22 6',
 mountain:'M2 20L11 3l5 10 2-4 4 11zM8 9l3 2 2-3',
 pin:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12zM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0z',
 vote:'M4 13l-2 5v3h20v-3l-2-5M2 18h20M6 3h12v12H6zM9 9l2 2 4-4',
 trend:'M2 20h20M2 16l6-8 6 4 7-9M15 3h6v6',
 code:'M7 6l-5 6 5 6M17 6l5 6-5 6M14 3l-4 18',
 window:'M2 4h20v16H2zM2 9h20M6 6.5h.3M9 6.5h.3M12 9v11',
};
function icon(id){
 if(!Object.hasOwn(paths,id))throw Error('Missing icon '+id);
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[id]+'"/></svg>';
}
const anchors={
 metier:'market-plus',automatisation:'market-plus',jeux:'kikalmo',maison:'maison',
 donnees:'bodyos',cinema:'pills',cartes:'atlas',atelier:'inktober'
};
const symbols={koban:'coin','green-room':'alien',kikalmo:'game','plan-large':'search',
 'double-programme':'seats','strate-3d':'printer','market-plus':'layers',fusion:'sheet',atlas:'map',bodyos:'pulse',
 inktober:'spark',etiquette:'label'};
const themes={metier:4,automatisation:11,jeux:1,maison:6,donnees:8,cinema:13,cartes:10,atelier:0};
const shortNames={promesses:'Promesses',trame:'Fournisseurs','controle-sap':'Tarifs SAP',recap:'Équipe Tarif',fusion:'Fusion Excel',
 'macros-sap':'Macros SAP',simulations:'Simulations',courriels:'Courriels',habitat:'Habitat',tableau:'Tableau 3D',reliquaire:'Le Reliquaire',
 kline:'Kline',bilans:'Bilans de code',portfolio:'Portfolio'};
export const catalogue=families.flatMap(f=>f.projects.map(p=>{
 const links=[];
 if(p.href)links.push({href:p.href,label:p.action,external:p.href.startsWith('https:')});
 if(p.source)links.push({href:p.source,label:'Code source',external:true});
 const parent=anchors[f.id],symbol=symbols[p.id]||p.icon;
 if(!paths[symbol])throw Error('Missing drawing for '+p.id);
 return {...p,links,parent,section:f.id,family:f.title,theme:themes[f.id],mark:paths[symbol],
  short:shortNames[p.id]||p.title,anchor:p.id==='renovation'?'maison':p.id};
}));
export const related=(parent,points=false)=>catalogue.filter(p=>p.parent===parent&&p.anchor!==parent&&(!points||p.id!=='tableau'));
export const gamepad=icon('game');
export const selectionHtml=`<dialog class="project-finder" id="finder" aria-label="Rechercher dans le portfolio">
 <form role="search" aria-label="Rechercher dans le portfolio">
  <label>${icon('search')}<input type="search" enterkeyhint="search" spellcheck="false" placeholder="Rechercher…" aria-label="Rechercher" autocomplete="off" maxlength="80" autofocus></label>
  <button type="button" class="find-close" aria-label="Fermer la recherche">${icon('close')}</button>
 </form>
 <p role="status" class="find-status"></p>
 <div class="find-results"></div>
</dialog>
<script type="module" src="/portfolio-assets/selection.mjs?v=expo1"></script>`;

export const searchButton=`<button type="button" class="find-open" aria-label="Rechercher" title="Rechercher (Ctrl + K)" aria-haspopup="dialog" aria-controls="finder" aria-keyshortcuts="Control+k Meta+k">${icon('search')}<span>Rechercher</span></button>`;

function card(p){
 const picture=`<img loading="lazy" decoding="async" alt="" src="${esc(p.cover)}">`;
 const links=p.links.map(l=>`<a href="${esc(l.href)}" aria-label="${esc(l.label+' · '+p.title)}"${l.external?' target="_blank" rel="noopener noreferrer"':''}>${esc(l.label)}</a>`).join('');
 const art=`<div class="piece-art">${picture}</div>`;
 return `<article class="related-piece" id="${p.id}" data-piece="${p.id}" tabindex="-1">
  ${art}<div class="piece-text"><h4>${esc(p.title)}</h4><p>${esc(p.summary)}</p>${links?'<div class="piece-links">'+links+'</div>':''}</div>
 </article>`;
}
const allGames=`<a class="open-arcade" href="/games/">
 <span class="piece-art"><img alt="" src="/games/manette.svg" width="104" height="72"></span>
 <span class="piece-text"><strong>Games</strong><span>Retrouve tous les jeux, en solo ou à plusieurs.</span><span class="play-all">Voir tous les jeux</span></span>
</a>`;
export function cluster(parent){
 return families.filter(f=>anchors[f.id]===parent).map(f=>{
  const cards=related(parent).filter(p=>p.section===f.id).map(card);
  if(f.id==='jeux')cards.push(allGames);
  return `<div class="related-works" data-subject="${f.id}"><h3>${esc(f.title)}</h3>
   <div class="piece-grid cols-${cards.length}">${cards.join('\n')}</div></div>`;
 }).join('\n');
}
export const relatedHtml=Object.fromEntries([...new Set(Object.values(anchors))].map(id=>[id,cluster(id)]));
export const subjectsHtml='<nav class="work-subjects" aria-label="Familles de projets">'+
 families.map(f=>'<a href="#'+f.projects[0].id+'">'+icon(f.icon)+esc(f.title)+'</a>').join('')+'</nav>';
