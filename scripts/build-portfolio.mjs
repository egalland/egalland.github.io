import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {journeyHtml,extraCovers} from './journey.mjs';
import {PROJECT_GROUPS} from '../points/motion-core.mjs';
import {gamepad, searchButton, selectionHtml, catalogue, related, cluster, relatedHtml, subjectsHtml} from './selection.mjs';

import {studioHtml,studioAssetsHtml,publishStudios} from './studio.mjs';
import {arcadeCardsHtml,onlineCount} from './arcade.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const data=JSON.parse(fs.readFileSync(path.join(root,'portfolio/content.json'),'utf8'));
const escape=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const render=(template,values)=>template.replace(/\{\{([\w.-]+)\}\}/g,(_,key)=>{
 const value=key.split('.').reduce((v,k)=>v?.[k],values);
 if(value===undefined)throw new Error('Missing portfolio field: '+key);
 return (key.endsWith('Html')||key.startsWith('relatedHtml.'))?value:escape(value);
});
const save=(name,content)=>{const target=path.join(root,name);fs.mkdirSync(path.dirname(target),{recursive:true});fs.writeFileSync(target,content);};
const link=({label,href,external},className='project-link')=>`<a class="${className}" href="${escape(href)}"${external?' target="_blank" rel="noopener noreferrer"':''}>${escape(label)}${external?' <span aria-hidden="true">↗</span>':''}</a>`;
const tags=items=>`<div class="skills">${items.map(t=>`<span>${escape(t)}</span>`).join('')}</div>`;
const [kikalmo,market,maison,bodyos,pills]=data.projects;
const [livre,redim,atlas]=data.atelier.projects;
publishStudios(save);
save('games/index.html',render(fs.readFileSync(path.join(root,'portfolio/games.template.html'),'utf8'),{arcadeCardsHtml}));
save('portfolio-assets/selection-data.mjs','export default '+JSON.stringify(catalogue).replaceAll('<','\\u003c')+';\n');
const highlights=Object.fromEntries(catalogue.map(p=>[p.anchor,p]));
function withSource(id,links){
 const source=highlights[id]?.source;
 return source?[...links,{label:'Code source',href:source,external:true}]:links;
}
save('portfolio-assets/content.mjs','export default '+JSON.stringify(data).replaceAll('<','\\u003c')+';\n');
const {chapters:chromeChapters}=await import('../chrome/chapters.js');
const chapters=[],pointsFrames=[{id:'home',title:'Accueil'}];
function addProjects(parent){
 for(const entry of related(parent,true)){
  const words=entry.short.split(' ');
  const title=words.length===1?'<em>'+escape(words[0])+'.</em>':escape(words.shift())+'<br><em>'+escape(words.join(' '))+'.</em>';
  chapter({id:entry.id,formation:entry.id,label:entry.title,title,theme:entry.theme,
   category:entry.family,description:entry.summary,links:entry.links,
   extra:entry.title!==entry.short?'<p class="piece-fullname">'+escape(entry.title)+'</p>':'',
   className:'piece-chapter'});
 }
}
function chapter({id,formation,label,title,description='',category='',links=[],extra='',cursor=id,theme=formation,sharp=false,className=''}){
 const i=chapters.length;
 pointsFrames.push({id,title:label});
 const featured=highlights[id==='maison-reseaux'?'tableau':id];
 if(featured&&className!=='piece-chapter'){
  links=withSource(featured.anchor,links);
  if(id==='maison-reseaux')description=featured.summary;
 }
 chapters.push(`<section class="chapter ${className}" id="${id}" data-scene="${i}" data-formation="${formation}" data-theme="${theme}" data-label="${escape(label)}" data-cursor="${cursor}"${sharp?' data-sharp="true"':''} aria-labelledby="${id}-title"><div class="panel"><article class="copy">${category?`<p class="eyebrow">${escape(category)}</p>`:''}<h2 id="${id}-title">${title}</h2>${description?`<p class="description">${escape(description)}</p>`:''}${extra}<div class="point-links">${links.map(l=>link(l)).join('')}</div></article></div></section>`);
}
chapters.push(`<section class="chapter intro current" id="home" data-scene="0" data-formation="0" data-theme="0" data-label="${escape(data.profile.name)}" data-cursor="home" aria-labelledby="intro-title"><div class="panel"><div class="intro-kicker mono">${data.hero.eyebrowHtml}</div><h1 id="intro-title">${data.hero.titleHtml.replace('class="muted"','class="elastic-word"')}</h1><div class="intro-bottom">${tags(data.hero.metrics.map(m=>m.value))}<a class="text-link" href="#kikalmo">${escape(data.hero.actions[0].label)} <span>↘</span></a></div><div class="scroll-cue mono"><span class="wheel"></span>DÉFILER POUR EXPLORER ↓</div></div></section>`);
chapter({id:kikalmo.id,formation:1,label:kikalmo.title,title:`<em>${escape(kikalmo.title)}.</em>`,category:kikalmo.category+' · '+kikalmo.status,description:kikalmo.description,links:kikalmo.links,extra:tags(kikalmo.tags)});
chapter({id:'kikalmo-personnage',formation:2,label:'Kikalmo / Personnalisation',title:'Les<br><em>avatars.</em>',category:kikalmo.title,links:kikalmo.links,cursor:kikalmo.id});
chapter({id:'kikalmo-interface',formation:3,label:'Kikalmo / Salons',title:'Les<br><em>salons.</em>',category:kikalmo.title,links:kikalmo.links,cursor:kikalmo.id,sharp:true});
addProjects('kikalmo');
chapter({id:market.id,formation:4,label:market.title,title:'Market<br><em>Plus.</em>',category:market.category+' · '+market.status,description:market.description,links:market.links,extra:tags(market.tags)});
chapter({id:'market-interface',formation:5,label:'Market Plus / Point marché',title:'Point<br><em>marché.</em>',category:market.title,extra:`<p class="demo-note">${escape(market.preview.caption)}</p>`,links:market.links,cursor:market.id,sharp:true});
addProjects('market-plus');
chapter({id:maison.id,formation:6,label:maison.title,title:`<em>${escape(maison.title)}.</em>`,category:maison.category+' · '+maison.status,description:maison.description,links:maison.links,extra:tags(maison.tags)});
chapter({id:'maison-reseaux',formation:7,label:'Maison / Tableau électrique',title:'Tableau<br><em>électrique.</em>',category:maison.title,links:[maison.links[1]],cursor:'tableau'});
addProjects('maison');
chapter({id:bodyos.id,formation:8,label:bodyos.title,title:'Body<em>OS.</em>',category:bodyos.category+' · '+bodyos.status,description:bodyos.description,extra:tags(bodyos.tags)});
chapter({id:'bodyos-tendance',formation:9,label:'BodyOS / Progression',title:'La<br><em>progression.</em>',category:bodyos.title,extra:'<p class="demo-note">Courbes fictives.</p>',cursor:bodyos.id});
addProjects('bodyos');
chapter({id:pills.id,formation:14,theme:13,label:pills.title,title:`<em>${escape(pills.title)}.</em>`,category:pills.category+' · '+pills.status,description:pills.description,links:pills.links,extra:tags(pills.tags)});
addProjects('pills');
for(const [project,formation] of [[livre,10],[redim,11],[atlas,13]]){
 const title=project.id==='livre'?'Atelier<br><em>du livre.</em>':project.id==='atlas'?'Atlas /<br><em>WikiCartes.</em>':`<em>${escape(project.title)}.</em>`;
 chapter({id:project.id,formation,label:project.title,title,category:project.category,description:project.description,links:[{label:'Ouvrir '+project.title,href:project.href,external:project.href.startsWith('https://')}],cursor:project.id,sharp:project.id==='redim',theme:formation>12?10:formation});
}
addProjects('atlas');
chapter({id:'inktober',formation:15,label:'Inktober',title:data.inktober.titleHtml.replace('class="muted"','class="point-accent"'),category:data.inktober.category,description:data.inktober.description,links:[{label:'Explorer le calendrier',href:data.inktober.href,external:false}],theme:0,className:'inktober-chapter'});
addProjects('inktober');
const practices = data.about.practices.map(({verb,words,project,href}) =>
 `<li><a href="${escape(href)}"><strong>${escape(verb)}</strong><span>${escape(words)}</span><small>${escape(project)} ↗</small></a></li>`
).join('');
chapter({id:'about',formation:16,label:'Pratiques',title:data.about.titleHtml.replace('class="muted"','class="point-accent"'),extra:`<ul class="practice-list" id="parcours">${practices}</ul>`,theme:0,className:'practices-chapter'});
chapter({id:'contact',formation:12,label:'GitHub',title:data.contact.titleHtml.replace('class="muted"','class="point-accent"'),links:data.contact.links,theme:0,className:'outro'});
const dockHtml=journeyHtml(pointsFrames);
const positions=[[17,14],[50,6],[82,14],[85,39],[85,64],[81,88],[50,94],[18,88],[15,64],[15,39]];
const nodes=PROJECT_GROUPS.map(({id,label},i)=>`<a class="particle-destination" href="#${id}" style="--nx:${positions[i][0]}%;--ny:${positions[i][1]}%;--order:${i}"><span class="particle-cluster" aria-hidden="true">${Array.from({length:9},(_,n)=>`<i style="--dot:${n}"></i>`).join('')}</span><span>${escape(label)}</span></a>`).join('');
const menuHtml=`<div id="projectMenu" popover="auto" role="region" aria-label="Constellation des projets"><div class="constellation-heading mono"><span>Parcours</span>${searchButton}<button class="close-menu" aria-label="Fermer la navigation">×</button></div><nav class="constellation" aria-label="Projets et pratiques"><div class="constellation-orbit" aria-hidden="true"></div><div class="constellation-dust" aria-hidden="true">${Array.from({length:25},(_,i)=>`<i style="--x:${(i*37+13)%100}%;--y:${(i*53+7)%100}%;--delay:${-i*.37}s"></i>`).join('')}</div>${nodes}<a class="constellation-home" href="#home" aria-label="Retour à l’accueil"><span>eg.</span><small>ACCUEIL</small></a></nav><div class="constellation-tools"><button id="restartButton">↺ Recommencer</button><button id="motionButton" aria-pressed="false">Ⅱ Pause</button></div></div>`;
const themes = {curseurs:'Curseur', points:'Points', chrome:'Chrome', dossier:'Tour'};
function themeSwitchHtml(current) {
 const items = Object.entries(themes).map(([id, label]) => id === current
  ? `<span data-theme-choice="${id}" aria-current="page">${label}</span>`
  : `<a data-theme-choice="${id}" href="${id === 'dossier' ? '/dossier/' : '/?theme=' + id}">${label}</a>`);
 return `<div class="theme-switch" role="navigation" aria-label="Thème visuel">${items.join('')}</div>`;
}
function barActions(theme){
 const [id,target,hint]={
  curseurs:['explore-trigger','portfolio-menu','Accès rapides'],
  points:['projectsButton','projectMenu','Constellation'],
  chrome:['index-trigger','chain-index','Maillons de la chaîne'],
  dossier:['tour-trigger','lift-panel','Plan de la tour']
 }[theme];
 const popover=theme==='dossier'?'':' popovertarget="'+target+'"';
 const svg=path=>'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path+'"/></svg>';
 return '<div class="bar-actions">'+
  '<button class="bar-path" type="button" id="'+id+'"'+popover+' aria-controls="'+target+'" aria-expanded="false" title="'+hint+'" aria-label="Parcours · '+hint+'">'+svg('M4 6h16M4 12h16M4 18h16')+'<span>Parcours</span></button>'+
  '<button class="bar-motion" data-motion-switch type="button" aria-label="Mettre les animations en pause" aria-pressed="false">'+svg('M8 5v14M16 5v14')+svg('M7 4l12 8-12 8z')+'</button>'+
  '<a class="bar-games" href="/games/" aria-label="Games · Tous les jeux">'+gamepad+'<span>Games</span></a></div>';
}
function headerFields(theme) {
 const home = theme === 'chrome' ? '#chrome' : '#home';
 const brandHtml = `<a class="bar-brand" href="${home}" aria-label="Emmanuel Galland, accueil"><b aria-hidden="true">eg.</b><span>Emmanuel Galland</span></a>`;
 return {brandHtml,barActionsHtml:barActions(theme),highlights, themeSwitchHtml:themeSwitchHtml(theme),searchButtonHtml:searchButton,onlineCount,selectionHtml,relatedHtml,subjectsHtml};
}
save('chrome/index.html',render(fs.readFileSync(path.join(root,'portfolio/chrome.template.html'),'utf8'),{...headerFields('chrome'),dockHtml:journeyHtml(chromeChapters,true)}));
save('points/index.html',render(fs.readFileSync(path.join(root,'portfolio/points.template.html'),'utf8'),{...headerFields('points'),chaptersHtml:chapters.join('\n'),dockHtml,menuHtml,metaDescription:data.metaDescription}));
save('index.html',render(fs.readFileSync(path.join(root,'portfolio/page.template.html'),'utf8'),{...data,...headerFields('curseurs'),studioHtml,studioAssetsHtml}));
save('portfolio-assets/content.js','window.PORTFOLIO_CONTENT='+JSON.stringify(data).replaceAll('<','\\u003c')+';\n');
const cv = JSON.parse(fs.readFileSync(path.join(root, 'portfolio/cv.json'), 'utf8'));
const experienceHtml = cv.experience.map((item, index) => `<li id="experience-${index + 1}"><span class="period">${escape(item.period)}</span><div><h3>${escape(item.role)}</h3>${item.organization ? `<p class="organization">${escape(item.organization)}</p>` : ''}<p>${escape(item.description)}</p></div></li>`).join('\n');
const skillsHtml = cv.skills.map((item, index) => `<div id="skill-${index + 1}"><dt>${escape(item.name)}</dt><dd>${escape(item.tools)}</dd></div>`).join('\n');
const educationHtml = cv.education.map(item => `<li><span class="period">${escape(item.year)}</span><br><strong>${escape(item.name)}</strong>${item.description ? `<p>${escape(item.description)}</p>` : ''}</li>`).join('\n');
const projectNotices = {
 'market-plus': 'Réunion en cours. Les chiffres aussi.',
 kikalmo: 'Avis de recherche pour voyelles disparues.',
 maison: 'Les murs peuvent bouger pendant la visite.',
 bodyos: 'Les répétitions, elles, sont comptées.',
 pills: 'Salle de projection. Les débats débordent.',
 livre: 'On peut tourner les pages sans se mouiller le doigt.',
 redim: 'Les images doivent rentrer dans le cadre.',
 atlas: 'En cas d’égarement, suivre les liens bleus.',
 inktober: 'Les ombres sortent tous les jours d’octobre.'
};
function reelEntry(project) {
 const notice = projectNotices[project.id];
 const actions=withSource(project.id,project.links);
 const more = related(project.id);
 const jumps = more.filter((p,i)=>!i || p.section!==more[i-1].section)
  .map(p=>'<a href="#'+p.id+'">'+escape(p.family)+' ↓</a>').join('');
 const details = data.details[project.id === 'market-plus' ? 'market' : project.id];
 const features = details?.features.map(feature => `<li>${escape(feature)}</li>`).join('');
 const backdrop = highlights[project.id]?.cover || extraCovers[project.id];
 if (!backdrop) throw Error('Illustration absente pour '+project.id);
 return `<article class="reel-entry" id="${project.id}" aria-labelledby="${project.id}-title">
  <header class="project-screen" style="--screen-image:url('${backdrop}')">
   <div class="project-plaque">
    <p class="eyebrow">${escape(project.category)}${project.status ? ' · ' + escape(project.status.replace('● ', '')) : ''}</p>
    <h3 id="${project.id}-title">${escape(project.title)}</h3>${notice ? `
    <p class="project-notice">${escape(notice)}</p>` : ''}
   </div>
  </header>
  <div class="project-copy">${jumps ? '\n   <div class="reel-jumps">'+jumps+'</div>' : ''}
   <p class="project-summary">${escape(project.description)}</p>
   <ul class="project-tags" aria-label="Thèmes du projet">${project.tags.map(tag => `<li>${escape(tag)}</li>`).join('')}</ul>${actions.length ? `
   <div class="project-links">${actions.map(item => link(item)).join('')}</div>` : ''}${features ? `
   <ul class="project-features">${features}</ul>` : ''}
  </div>${jumps?'\n  '+cluster(project.id):''}
 </article>`;
}
const atelierEntries = [...data.atelier.projects, data.inktober].map(project => ({
 ...project,
 tags: [project.tagline],
 links: [{label: project.id === 'inktober' ? 'Explorer le calendrier' : 'Ouvrir ' + project.title, href: project.href, external: project.href.startsWith('https://')}]
}));
const practicesHtml = data.about.practices.map((item, index) =>
 `<li id="practice-${index + 1}"><a href="${escape(item.href === '#home' ? '#portfolio' : item.href)}"><strong>${escape(item.verb)}</strong><span>${escape(item.words)}</span><small>${escape(item.project)} ↗</small></a></li>`
).join('\n');
// La Tour présente aussi les trois réalisations d’origine qui ne figurent pas dans la sélection.
const tourGroups = new Map();
for (const project of catalogue) {
 if (project.anchor==='atlas') tourGroups.set('Atelier',[livre,redim]);
 if (!tourGroups.has(project.family)) tourGroups.set(project.family,project.parent==='pills'?[pills]:[]);
 tourGroups.get(project.family).push(project);
}
const tourDirectoryHtml = [...tourGroups].map(([family,items]) =>
 `<div><h2>${escape(family)}</h2>${items.map(project =>
  `<a href="#${project.anchor || project.id}">${escape(project.title)}</a>`).join('')}</div>`).join('\n');
save('dossier/index.html', render(fs.readFileSync(path.join(root, 'portfolio/dossier.template.html'), 'utf8'), {
 ...headerFields('dossier'),
 tourDirectoryHtml,
 profile: data.profile,
 cv,
 experienceHtml,
 skillsHtml,
 educationHtml,
 projectsHtml: data.projects.map(reelEntry).join('\n'),
 atelierHtml: atelierEntries.map(reelEntry).join('\n'),
 practicesHtml
}));
console.log('Portfolio et Games générés. '+catalogue.length+' projets et '+onlineCount+' jeux en ligne.');
