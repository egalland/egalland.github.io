import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {PROJECT_STARTS,LAST_SCENE,projectFor,nextProjectFor} from '../points/motion-core.mjs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url)),read=name=>fs.readFileSync(root+name,'utf8');
const data=JSON.parse(read('portfolio/content.json')),page=read('index.html');
const text=html=>html.replace(/<[^>]*>/g,' ').replaceAll('&amp;','&').replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&quot;','"').replace(/\s+/g,' ').trim();
test('les deux modes présentent les gestes, les projets et leurs liens depuis la même source',()=>{
 for(const html of [page,read('points/index.html')]){
  const shown=text(html);
  for(const item of [...data.projects,...data.atelier.projects,data.inktober]){
   assert.ok(shown.includes(item.description),item.id);
   for(const href of item.links?.map(link=>link.href)??[item.href])assert.ok(html.includes('href="'+href+'"'),href);
  }
  for(const practice of data.about.practices){
   for(const value of [practice.verb,practice.words,practice.project])assert.ok(shown.includes(value),value);
   assert.ok(html.includes('href="'+practice.href+'"'),practice.href);
  }
  assert.ok(shown.includes('Savoir-faire.')||shown.includes('Savoir -faire.'));
  assert.doesNotMatch(shown,/Analyste Tarif|Saint-Gobain|Licence informatique|Mon parcours/i);
  assert.ok(!html.includes('href="https://market-plus.'));
 }
});
test('Pills est une pièce autonome dans les deux présentations et donne accès au dépôt public',()=>{
 for(const html of [page,read('points/index.html')]){
  const pills=html.match(/<(article|section)\b[^>]*\bid="pills"[^>]*>([\s\S]*?)<\/\1>/);
  assert.ok(pills);
  assert.match(pills[2],/href="https:\/\/github\.com\/egalland\/Pills"/);
  for(const tag of data.projects.find(project=>project.id==='pills').tags)assert.ok(text(pills[2]).includes(tag),tag);
 }
});
test('la vue Curseurs conserve des ancres uniques dans un document autonome',()=>{
 const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);assert.equal([...page.matchAll(/<main\b/g)].length,1);assert.ok(!/<iframe|<template|view-choice|data-view-switch/.test(page));
 for(const p of [...data.projects,...data.atelier.projects,data.inktober])assert.equal(ids.filter(id=>id===p.id).length,1);
 for(const name of ['points','curseurs','chrome'])assert.ok(page.includes('data-theme-choice="'+name+'"'));
 for(const [,id] of page.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(id),id);
 assert.ok(!page.includes('data-theme-choice="glitch"'));assert.ok(!page.includes('glitch.css'));
 assert.ok(page.includes('portfolio.mjs'));assert.ok(!page.includes('src="/portfolio-assets/app.js'));assert.ok(!page.includes('{{'));
});
test('les anciennes adresses gardent le thème et la section dans le document commun',()=>{
 for(const theme of ['curseurs'])for(const hash of ['#kikalmo','#redim','#kikalmo-interface','#parcours']){
  const alias=read(theme+'/index.html');assert.ok(!alias.includes('<main'));let actual;
  const location={href:'https://egalland.github.io/'+theme+'/?test=1'+hash,search:'?test=1',hash,replace:value=>{actual=value;}};
  vm.runInNewContext(alias.match(/<script>(.*?)<\/script>/s)[1],{URL,location});const u=new URL(actual);
  assert.equal(u.pathname,'/');assert.equal(u.searchParams.get('theme'),theme);assert.equal(u.searchParams.get('test'),'1');assert.equal(u.hash,hash==='#kikalmo-interface'?'#kikalmo':hash==='#parcours'?'#about':hash);
 }
});
test('les évolutions du portfolio et de la salle d’arcade préservent les autres applications',()=>{
 const changed=(...refs)=>execFileSync('git',['diff','--name-only',...refs],{cwd:root,encoding:'utf8'}).trim().split('\n').filter(Boolean);
 const portfolio=/^(?:index\.html$|README\.md$|source-history\/portfolio-chrome\.bundle$|chrome\/|dossier\/|portfolio-assets\/|points\/|curseurs\/|portfolio\/|scripts\/|tests\/portfolio-)/;
 // Les redirections Kikalmo et la publication de Python FM sont intervenues
 // entre les deux séries de changements du portfolio.
 for(const name of changed('48359f09fe15e09fd8c8e3409ed302b7a66d11e0','07d4c0aac5b32f9fbf98ccb23c2420c3009b3d11'))assert.match(name,portfolio,name);
 const beforeArcade='d0e3550b19ba79226a5847a7a6dc9ddcd0eab858';
 for(const name of changed('fdd4a291d8b92ab58c2008c6cef7feafc55cfd69',beforeArcade)){
  if(!name.startsWith('games/greenroom/'))assert.match(name,portfolio,name);
 }
 const arcade=/^(?:games\/(?:solvane\/|greenroom\/|koban\/|plan-large\/|index\.html$|arcade\.(?:css|js)$|manette\.svg$)|tests\/arcade\.test\.mjs$)/;
 const studio=/^projets\/(?:(?:sti3d|rewind|folio|mue|vigie|fracture)\/index\.html$|folio\/collection\/)/;
 const calendar=/^(?:(?:02|11|18|20|2[3-9]|3[01])\/index\.html|inktober-2026\/(?:app\.js|index\.html|README\.md|(?:calendar|metrics-sources|projects)\.json)|tests\/check-(?:calendar|routes)\.mjs)$/;
 for(const name of changed(beforeArcade)){
  if(!arcade.test(name)&&!calendar.test(name)&&!studio.test(name))assert.match(name,portfolio,name);
 }
});

test('Points retrouve ses tableaux indépendants avec les mêmes contenus et liens',()=>{
 const points=read('points/index.html');assert.ok(points.includes('id="particles"'));assert.equal([...points.matchAll(/data-scene=/g)].length,48);
 assert.deepEqual([...points.matchAll(/data-formation="(\d+)"/g)].map(m=>Number(m[1])).sort((a,b)=>a-b),Array.from({length:17},(_,i)=>i));
 for(const p of [...data.projects,...data.atelier.projects,data.inktober]){assert.ok(text(points).includes(p.description),p.id);assert.ok(points.includes('id="'+p.id+'"'));}
 assert.ok(!points.includes('portfolio.mjs'));assert.match(points,/<script type="module" src="\/points\/app\.js(?:\?[^"]*)?"/);
});

test('la sélection conserve trois outils et donne une section et une entrée propres à Inktober',()=>{
 assert.deepEqual(data.atelier.projects.map(p=>p.id),['livre','redim','atlas']);
 for(const html of [page,read('points/index.html')]){
  assert.ok(!html.includes('four-en-route'));assert.ok(!html.includes('biscuit-du-jour'));
  assert.match(html,/<section[^>]*id="inktober"/);assert.ok(html.includes('href="/inktober-2026/"'));
 }
 assert.ok(!/<a class="lab-card[^>]*id="inktober"/.test(page));
 const intro=text(read('points/index.html'));
 for(const axis of data.hero.metrics)assert.ok(intro.includes(axis.value),axis.value);
 assert.match(page,/<a class="arcade-banner" href="\/games\/">[\s\S]*?Voir les jeux[\s\S]*?<\/a>/);
 assert.match(page,/<a class="open-arcade" href="\/games\/">/);
});
test('tous les groupes et le dernier tableau Points suivent les scènes réellement générées',()=>{
 const html=read('points/index.html');
 const scenes=[...html.matchAll(/<section[^>]*id="([^"]+)"[^>]*data-scene="(\d+)"/g)].map(m=>m[1]);
 const targets=[...html.matchAll(/<a href="#([^"]+)" data-project="(\d+)"/g)].map(m=>m[1]);
 assert.equal(LAST_SCENE,scenes.length-1);assert.deepEqual(PROJECT_STARTS,targets.map(id=>scenes.indexOf(id)));
 PROJECT_STARTS.forEach((start,i)=>assert.equal(projectFor(start),i));
 assert.equal(nextProjectFor(scenes.indexOf('atlas')),scenes.indexOf('inktober'));
 assert.equal(nextProjectFor(LAST_SCENE),0);
});


test('les URL de thème et les anciens dossiers conservent projet et paramètres',()=>{
 const route=read('portfolio-assets/theme-route.js');
 const run=(href,view)=>{
  let target=null;
  vm.runInNewContext(route,{URL,document:{currentScript:{dataset:{view}},documentElement:{dataset:{},style:{}}},
   location:{href,replace:url=>{target=url}},history:{state:null,replaceState:(_,__,url)=>{target=url}}});
  return target;
 };
 for(const theme of ['chrome','points','dossier']){
  const canonical='https://egalland.github.io/?theme='+theme+'&lang=fr#pills';
  const doc=run(canonical,'curseurs');
  assert.equal(new URL(doc).pathname,'/'+theme+'/');
  assert.equal(run(doc,theme),canonical);
  assert.equal(run('https://egalland.github.io/'+theme+'/#atlas',theme),'https://egalland.github.io/?theme='+theme+'#atlas');
 }
 assert.equal(run('https://egalland.github.io/','curseurs'),null);
});

test('les quatre en-têtes partagent le même sélecteur et gardent le projet dans les liens',async()=>{
 const {themeUrl}=await import('../portfolio-assets/theme-switch.mjs');
 const views={curseurs:'index.html',points:'points/index.html',chrome:'chrome/index.html',dossier:'dossier/index.html'};
 for(const [current,file] of Object.entries(views)){
  const html=read(file);
  const header=html.match(/<header\b[\s\S]*?<\/header>/)[0];
  const control=header.match(/<div class="theme-switch"[^>]*>(.*?)<\/div>/)[1];
  assert.deepEqual([...control.matchAll(/data-theme-choice="([^"]+)"/g)].map(m=>m[1]),Object.keys(views));
  assert.equal((control.match(/aria-current="page"/g)||[]).length,1);
  assert.ok(control.includes('<span data-theme-choice="'+current+'" aria-current="page">'));
  assert.match(html,/href="\/portfolio-assets\/theme-switch\.css(?:\?[^"]*)?"/);
  assert.match(header,/<header class="portfolio-bar[^"]*"><a class="bar-brand".*?<b aria-hidden="true">eg\.<\/b><span>Emmanuel Galland<\/span><\/a><div class="theme-switch"/);
  assert.ok(header.indexOf('class="bar-actions') > header.indexOf('class="theme-switch'));
  for(const target of Object.keys(views).filter(t=>t!==current)){
   assert.ok(control.includes('href="' + (target === 'dossier' ? '/dossier/' : '/?theme=' + target) + '"'));
   for(const [chapter,expected] of [['pills','pills'],['atelier','livre'],['chrome','home']]){
    const url=new URL(themeUrl(target,chapter,'https://egalland.github.io/?lang=fr&theme='+current),'https://egalland.github.io/');
    assert.equal(url.pathname, target === 'dossier' ? '/dossier/' : '/');
    assert.equal(url.hash,'#'+expected);
    assert.equal(url.searchParams.get('theme'),target);
    assert.equal(url.searchParams.get('lang'),'fr');
   }
  }
 }
});

test('Tour affiche les éléments du CV, les projets communs et des ancres uniques', () => {
 const html = read('dossier/index.html');
 assert.match(html, /<title>Tour — Emmanuel Galland<\/title>/);
 assert.doesNotMatch(html, /mobile-floor-nav|dossier-menu-trigger|\/chrome\/lettering\//);
 const cv = JSON.parse(read('portfolio/cv.json'));
 const shown = text(html);
 const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
 assert.equal(new Set(ids).size, ids.length);
 for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
 for (const item of [...data.projects, ...data.atelier.projects, data.inktober]) {
  assert.ok(ids.includes(item.id), item.id);
  assert.match(html, new RegExp('class="project-plaque"[\\s\\S]*?<h3 id="' + item.id + '-title"'));
  assert.ok(shown.includes(item.description), item.id);
  for (const href of item.links?.map(link => link.href) ?? [item.href]) assert.ok(html.includes('href="' + href + '"'), href);
 }
 for (const item of cv.experience) assert.ok(shown.includes(item.role), item.role);
 for (const item of cv.education) assert.ok(shown.includes(item.name), item.name);
 assert.ok(html.includes('href="https://egalland.github.io/?theme=dossier"'));
 assert.ok(html.includes('id="print-cv"'));
});

test('les ancres propres au CV pointent vers Pratiques dans les autres vues', async () => {
 const {themeUrl} = await import('../portfolio-assets/theme-switch.mjs');
 for (const theme of ['curseurs', 'points', 'chrome']) {
  for (const section of ['parcours', 'competences']) {
   assert.equal(themeUrl(theme, section, 'https://egalland.github.io/?theme=dossier'), '/?theme=' + theme + '#about');
  }
 }
});

test('les commandes de cabine ouvrent chacune un étage de Tour', () => {
 const html = read('dossier/index.html');
 const nav = html.match(/<nav class="lift-buttons"[\s\S]*?<\/nav>/)[0];
 const buttons = [...nav.matchAll(/href="#([^"]+)" data-floor="([^"]+)"/g)].map(([, id, number]) => [id, number]);
 assert.deepEqual(buttons, [
  ['contact', '5'], ['about', '4'], ['work', '3'], ['atelier', '2'],
  ['competences', '1'], ['home', 'R'], ['parcours', '−1']
 ]);
 for (const [id] of buttons) assert.match(html, new RegExp('<section[^>]+id="' + id + '"'));
 assert.match(html, /class="lift-doors" aria-hidden="true"/);
});

test('chaque étage possède un décor et un accès au contenu', () => {
 const html = read('dossier/index.html');
 const scenes = read('dossier/scenes.css');
 for (const id of ['home', 'parcours', 'competences', 'work', 'atelier', 'about', 'contact', 'shaft']) {
  const rule = id === 'shaft'
   ? '.lift-shaft {--shaft-texture: url("scenes/shaft.webp")}'
   : '[data-room="' + id + '"] .room-scenery {background-image: url("scenes/' + id + '-panorama.webp")}';
  assert.ok(scenes.includes(rule));
  const filename = id === 'shaft' ? 'shaft.webp' : id + '-panorama.webp';
  assert.equal(fs.readFileSync(new URL('../dossier/scenes/' + filename, import.meta.url)).toString('ascii', 8, 12), 'WEBP');
 }
 for (const control of ['room-hotspot', 'room-back', 'console-close']) {
  assert.match(html, new RegExp('<button class="' + control + '"'));
 }
});

test('le panorama dispose de commandes et de points liés à du contenu réel', () => {
 const html = read('dossier/index.html');
 const css = read('dossier/dossier.css');
 const source = read('dossier/dossier.mjs');
 assert.match(html, /href="#work" data-floor="3" data-level="3"/);
 assert.match(html, /href="#atelier" data-floor="2" data-level="2"/);
 assert.match(html, /href="#parcours" data-floor="−1" data-level="-1"/);
 const spots = source.match(/const roomStops = \{([\s\S]*?)\n\};/)[1];
 assert.match(html, /class="room-view" tabindex="0"/);
 assert.equal([...html.matchAll(/class="room-scenery"/g)].length, 1);
 assert.doesNotMatch(html, /room-passages|room-explore|id="dossier-context"/);
 assert.match(html, /class="lift-header"[\s\S]*class="floor-label"/);
 const tour = read('dossier/tour.css');
 assert.ok(html.includes('href="/dossier/tour.css'));
 assert.match(tour, /\.lift:not\(\[data-console\]\) \.lift-console \{[^}]*display:grid[^}]*grid-column:2/);
 assert.match(tour, /\.lift:not\(\[data-console\]\) \.lift-buttons \{grid-template-columns:repeat\(7,/);
 assert.doesNotMatch(css + tour, /\.lift:not\(\[data-console[^\{]*\.lift-console \{[^}]*display:\s*none/);
 assert.match(html, /class="lift-controls"[^>]*>[\s\S]*?data-step="1"[\s\S]*?class="lift-display"[\s\S]*?data-step="-1"/);
 assert.match(html, /class="room-directory" hidden aria-label="Dans cette pièce"/);
 assert.match(spots, /home: \[\]/);
 assert.match(spots, /contact: \[\]/);
 assert.match(html, /data-welcome="home"[\s\S]*?class="lift-projects" href="#work"[\s\S]*?data-print/);
 assert.match(source, /copy\.querySelector\(.*\)\?\.setAttribute\('data-highlight'/);
 const graphics = [...html.matchAll(/class="project-screen" style="--screen-image:url\('([^']+)'\)"/g)];
 assert.equal(graphics.length,[...html.matchAll(/class="reel-entry"/g)].length);
 for(const [,asset] of graphics)assert.ok(fs.existsSync(new URL('..'+asset,import.meta.url)),asset);
 assert.match(source, /objectVisual\.replaceChildren\(photo\)/);
 assert.match(css, /\.room-view \{[^}]*inset: 0[^}]*overflow: auto hidden[^}]*scrollbar-width: none/);
 assert.doesNotMatch(html, /room-scroller|room-navigation|data-room-step/);
 assert.match(css, /--panorama-width: max\(100%, 300cqh\)/);
 assert.match(css, /\.room-scenery \{[^}]*width: var\(--panorama-width\)[^}]*height: 100%/);
 assert.match(css, /\.shaft-floor \{[^}]*background-position: var\(--pan-offset, 0px\) center[^}]*background-size: var\(--panorama-width\) 100%/);
 assert.match(html, /class="room-pan-hint" aria-hidden="true"/);
 assert.match(source, /roomView.scrollLeft = floorPanOffset\(floor, target\)/);
 assert.match(source, /floor === floors\[current\] \? roomView.scrollLeft\s*: floorPanOffset\(floor, floor === targetFloor \? target : null\)/);
 assert.match(html, /class="room-hotspot-marker" aria-hidden="true">\+<\/span>/);
 assert.doesNotMatch(html, /room-hotspot-action/);
 assert.match(source, /stepFloor\(-Math.sign\(wheelGesture.distance\)\)/);
 assert.match(source, /stepFloor\(Math.sign\(dy\)\)/);
 assert.match(source, /roomView.addEventListener\('lostpointercapture', event => \{[^}]*if \(event.target === roomView\) endDrag\(event\)/);
 assert.match(source, /scenery\.animate\([\s\S]*?duration: \d+, easing:/);
 assert.match(source, /animation.finished[\s\S]*select\('#' \+ stop.dataset.target/);
 const targets = [...spots.matchAll(/\['([a-z\d-]+)', /g)].map(([, id]) => id);
 assert.equal(new Set(targets).size, targets.length);
 const arrivals = source.match(/const arrivalObjects = \{([\s\S]*?)\n\};/)[1];
 for (const [, floor, id] of arrivals.matchAll(/([a-z]+): '([a-z\d-]+)'/g)) {
  const room = spots.split('\n').find(line => line.trimStart().startsWith(floor + ':'));
  assert.ok(room?.includes("['" + id + "',"), floor + ' doit cadrer un objet de son étage');
 }
 for (const id of targets) assert.ok(html.includes('id="' + id + '"'), id);
 for (const [, id] of html.matchAll(/class="reel-entry" id="([^"]+)"/g)) assert.ok(targets.includes(id), id);
});
