import fs from 'node:fs';

const families=JSON.parse(fs.readFileSync(new URL('../portfolio/selection.json',import.meta.url),'utf8'));
const size=families.reduce((n,f)=>n+f.projects.length,0);
const esc=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const paths={
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5',
 close:'M5 5l14 14M19 5L5 19',
 arrow:'M6 18L18 6M6 6h12v12',
 game:'M8 5h8q3 0 4 4l1.5 7q.5 5-3 3l-4-4h-5l-4 4q-3.5 2-3-3L4 9q1-4 4-4zM6 10h4M8 8v4M15 11h.2M17 9h.2',
 film:'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4M7 12h10',
 box:'M12 2l9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10',
 layers:'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
 sheet:'M3 4h18v16H3zM3 9h18M3 14.5h18M9 9v11M15 9v11',
 map:'M3 5l6-3 6 3 6-3v17l-6 3-6-3-6 3zM9 2v17M15 5v17',
 pulse:'M2 12h5l3-9 4 18 3-9h5',
 spark:'M10 3Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 3zM19 2v6M16 5h6',
 cube:'M2 12l5-3 5 3 5-3 5 3v6l-5 3-5-3-5 3-5-3zM2 12l5 3 5-3 5 3 5-3M7 15v6M17 15v6M12 12v6M7 9V5l5-3 5 3v4M7 5l5 3 5-3M12 8v4',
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
export const selectionLinkHtml='<a class="work-launch" href="?projets=tous" aria-haspopup="dialog" aria-controls="work-index" aria-label="Explorer les '+size+' projets">'+icon('grid')+'<span>'+size+' <span>projets</span></span></a>';
const itemLink=(url,label,name)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(label+' · '+name)+'">'+esc(label)+icon('arrow')+'</a>';
function project(p){
 const visual=p.cover?'<img loading="lazy" decoding="async" alt="" src="'+esc(p.cover)+'">':icon(p.icon);
 const links=(p.href?itemLink(p.href,p.action,p.title):'')+(p.source?itemLink(p.source,'Code source',p.title):'');
 return '<article class="work-item" data-piece="'+p.id+'" data-space="'+p.tags.includes('3D')+'">'+
  '<div class="work-visual">'+visual+'</div><div class="work-body">'+
  '<div class="work-name"><h4>'+esc(p.title)+'</h4><small>'+p.tags.join(' + ')+'</small></div>'+
  '<p>'+esc(p.summary)+'</p>'+(links?'<div class="work-links">'+links+'</div>':'')+'</div></article>';
}
function familyButton(key,title,symbol,n){
 return '<button type="button" data-family="'+key+'" aria-pressed="'+(key==='tous')+'">'+icon(symbol)+'<span>'+esc(title)+'</span><b>'+n+'</b></button>';
}
const buttons=familyButton('tous','Tous les projets','grid',size)+families.map(f=>familyButton(f.id,f.title,f.icon,f.projects.length)).join('');
const body=families.map(f=>'<section class="work-group" data-group="'+f.id+'"><h3>'+esc(f.title)+'</h3><div class="work-grid">'+f.projects.map(project).join('')+'</div></section>').join('\n');
export const selectionHtml=[
 '<dialog id="work-index" aria-labelledby="work-heading">',
 '<div class="work-top"><h2 id="work-heading">Projets<span role="status" id="work-count">'+size+'</span></h2>',
 '<label class="work-search">'+icon('search')+'<input type="search" placeholder="Rechercher un projet" aria-label="Rechercher un projet" maxlength="120" autocomplete="off"></label>',
 '<button type="button" class="work-close" aria-label="Fermer les projets" autofocus>'+icon('close')+'</button></div>',
 '<div class="work-layout"><div class="work-side"><div class="work-families" role="group" aria-label="Familles de projets">'+buttons+'</div>',
 '<div class="work-options"><button type="button" aria-pressed="false" data-spatial>'+icon('box')+'Avec 3D</button></div></div>',
 '<div class="work-scroll" tabindex="0" role="region" aria-label="Liste des projets">'+body,
 '<div class="work-empty" hidden><p>Aucun projet ne correspond à ces critères.</p><button type="button">Tout afficher</button></div>',
 '</div></div></dialog>',
 '<script type="module" src="/portfolio-assets/selection.mjs"></script>'
].join('\n');
