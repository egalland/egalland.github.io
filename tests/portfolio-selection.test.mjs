import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {catalogue,selectionHtml} from '../scripts/selection.mjs';
import data from '../portfolio-assets/selection-data.mjs';
import {chapters,chapterFromHash} from '../chrome/chapters.js';
import {advances} from '../chrome/lettering/metrics.js';
const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const groups=JSON.parse(read('portfolio/selection.json'));
const records=groups.flatMap(g=>g.projects);
test('Les huit familles présentent les projets une seule fois',()=>{
 assert.equal(groups.length,8);
 assert.equal(new Set(groups.map(g=>g.id)).size,groups.length);
 assert.equal(records.length,38);
 assert.equal(new Set(records.map(p=>p.id)).size,records.length);
 for(const p of records){
  assert.ok(p.summary && p.title && p.tags.length);
  assert.deepEqual(p.tags,['Dev','3D'].filter(t=>p.tags.includes(t)));
  assert.ok(p.cover,p.id);
  assert.ok(existsSync(new URL('.'+p.cover,root)),p.cover);
  if(p.restricted)assert.ok(!p.href&&!p.source);
  else assert.ok(p.href||p.source);
  if(p.source)assert.match(p.source,/^https:\/\/github\.com\/egalland\//);
  if(p.href)assert.match(p.href,/^(?:https:\/\/|\/(?=[a-z]))/);
 }
 assert.deepEqual(groups.find(g=>g.id==='jeux').projects.map(p=>p.id),
   ['kikalmo','green-room','koban','plan-large','cineboom','spectra','solvane']);
 assert.ok(!records.some(p=>['maille-city','cubora'].includes(p.id)));
 assert.deepEqual(records.find(p=>p.id==='strate-3d').tags,['Dev','3D']);
 assert.equal(records.find(p=>p.id==='tableau').href,'/elec/');
 assert.equal(records.find(p=>p.id==='green-room').href,'/games/greenroom/');
 assert.equal(records.find(p=>p.id==='kikalmo').href,'https://kikalmo.fr/');
 const publicFields=['id','title','summary','tags','cover','icon','source','href','action','restricted'];
 for(const p of records)assert.ok(Object.keys(p).every(field=>publicFields.includes(field)));
});
test('Green Room se joue sous son adresse Pages et utilise le serveur commun',()=>{
 const route=records.find(p=>p.id==='green-room').href;
 const html=read(route.slice(1)+'index.html');
 assert.match(html,/<title>Green Room/);
 assert.doesNotMatch(html,/<iframe|http-equiv="refresh"/i);
 const files=Array.from(html.matchAll(/(?:src|href)="(\/[^"]+)"/g),m=>m[1]);
 for(const path of files){
  assert.ok(path.startsWith(route),path);
  assert.ok(existsSync(new URL('.'+path,root)),path);
 }
 const script=read(files.find(p=>p.endsWith('.js')).slice(1));
 assert.ok(script.includes('https://green-room.emmanuel-galland117.chatgpt.site'));
 assert.ok(script.includes('/api/room'));
 const css=read(files.find(p=>p.endsWith('.css')).slice(1));
 for(const [,path] of css.matchAll(/url\(["']?(\/[^"')]+)/g)){
  assert.ok(path.startsWith(route),path);
  assert.ok(existsSync(new URL('.'+path,root)),path);
 }
 for(const path of ['cast/stage/ziggy.webp','cast/watch/nova/close.webp','buzzer/ziggy.webp','sounds/giggle.mp3']){
  assert.ok(existsSync(new URL('.'+route+path,root)),path);
 }
});
test('La recherche partage le catalogue publié et les noms de ses ancres',()=>{
 assert.deepEqual(data,catalogue);
 assert.equal(new Set(data.map(p=>p.anchor)).size,records.length);
});
for (const file of ['index.html','points/index.html','chrome/index.html','dossier/index.html']){
 test(file+' intègre les 38 réalisations dans le parcours du thème',()=>{
  const html=read(file).replace(/\r\n/g,'\n');
  assert.ok(html.includes(selectionHtml));
  assert.equal((html.match(/data-theme-choice=/g)||[]).length,4);
  assert.match(html,/<dialog class="project-finder" id="finder"[^>]*>\s*<form role="search"/);
  assert.match(html,/href="\/portfolio-assets\/selection.css\?v=/);
  assert.doesNotMatch(html,/work-index|work-launch|\{\{|\&lt;article class=/);
  if(file==='chrome/index.html'){
   assert.equal(chapters.length,44);
   assert.equal(chapters.filter(c=>c.inline).length,records.length);
   for(const p of catalogue){
    const c=chapters[chapterFromHash('#'+p.anchor)];
    assert.equal(c.id,p.anchor);
    assert.deepEqual(c.links,p.links);
    assert.ok(advances[c.id].length);
    for(const i of advances[c.id].keys())assert.ok(existsSync(new URL('chrome/lettering/'+c.id+'-'+i+'.webp',root)));
   }
   return;
  }
  for(const p of catalogue){
   const id=file==='points/index.html'&&p.id==='tableau'?'maison-reseaux':p.anchor;
   assert.equal(html.split(' id="'+id+'"').length,2,p.title);
   for(const {href} of p.links)assert.ok(html.includes('href="'+href+'"'),p.title+' · '+href);
  }
  if(file==='points/index.html')assert.equal((html.match(/class="chapter piece-chapter"/g)||[]).length,31);
  else{
   assert.equal((html.match(/data-piece="/g)||[]).length,32);
   assert.equal((html.match(/class="related-works"/g)||[]).length,8);
  }
 });
}
