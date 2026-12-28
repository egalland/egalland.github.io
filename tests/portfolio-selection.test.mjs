import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {selectionHtml} from '../scripts/selection.mjs';
const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root),'utf8');
const groups=JSON.parse(read('portfolio/selection.json'));
const records=groups.flatMap(g=>g.projects);
test('Les huit familles présentent les projets une seule fois',()=>{
 assert.equal(groups.length,8);
 assert.equal(new Set(groups.map(g=>g.id)).size,groups.length);
 assert.equal(records.length,32);
 assert.equal(new Set(records.map(p=>p.id)).size,records.length);
 for(const p of records){
  assert.ok(p.summary && p.title && p.tags.length);
  assert.deepEqual(p.tags,['Dev','3D'].filter(t=>p.tags.includes(t)));
  if(p.cover)assert.ok(existsSync(new URL('.'+p.cover,root)),p.cover);
  if(p.restricted)assert.ok(!p.href&&!p.source);
  else assert.ok(p.href||p.source);
  if(p.source)assert.match(p.source,/^https:\/\/github\.com\/egalland\//);
  if(p.href)assert.match(p.href,/^(?:https:\/\/|\/(?=[a-z]))/);
 }
 assert.deepEqual(records.find(p=>p.id==='strate-3d').tags,['Dev','3D']);
 assert.equal(records.find(p=>p.id==='tableau').href,'/elec/');
 assert.equal(records.find(p=>p.id==='kikalmo').href,'https://kikalmo.fr/');
 const publicFields=['id','title','summary','tags','cover','icon','source','href','action','restricted'];
 for(const p of records)assert.ok(Object.keys(p).every(field=>publicFields.includes(field)));
});
for (const file of ['index.html','points/index.html','chrome/index.html','dossier/index.html']){
 test(file+' propose la même galerie et conserve le sélecteur de vues',()=>{
  const html=read(file).replace(/\r\n/g,'\n');
  assert.ok(html.includes(selectionHtml));
  assert.equal((html.match(/data-piece="/g)||[]).length,records.length);
  assert.equal((html.match(/data-theme-choice=/g)||[]).length,4);
  assert.match(html,/class="work-launch" href="\?projets=tous"/);
  assert.match(html,/href="\/portfolio-assets\/selection.css"/);
  assert.equal((html.match(/id="work-index"/g)||[]).length,1);
 });
}
