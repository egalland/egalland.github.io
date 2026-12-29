import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {chapters} from '../chrome/chapters.js';
import {catalogue} from '../scripts/selection.mjs';
import {PROJECT_GROUPS, LAST_SCENE, projectFor} from '../points/motion-core.mjs';

const root=new URL('../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const footer=html=>html.match(/<footer class="journey"[\s\S]+?<\/footer>/)[0];

for(const view of ['points','chrome']){
 test(view+' relie chaque miniature et rubrique à son étape dans le bon ordre',()=>{
  const html=read(view+'/index.html');
  const menu=footer(html);
  const pages=view==='chrome'?chapters.map(item=>item.id):
   Array.from(html.matchAll(/<section class="chapter [^"]*" id="([^"]+)" data-scene=/g),match=>match[1]);
  const frames=[...menu.matchAll(/<a href="#([^"]+)" data-frame="(\d+)" data-part="(\d+)" title="([^"]+)" aria-label="([^"]+)"/g)];
  const groups=[...menu.matchAll(/<a href="#([^"]+)"[^>]*? data-start="(\d+)">([^<]+)<\/a>/g)];
  assert.deepEqual(frames.map(m=>m[1]),pages);
  assert.equal(new Set(pages).size,pages.length);
  assert.equal(pages.length,view==='points'?LAST_SCENE+1:38);
  assert.deepEqual(groups.map(m=>m[1]),[pages[0],...PROJECT_GROUPS.map(g=>g.id),'contact']);
  for(const [i,[,id,number,part,title,label]] of frames.entries()){
   assert.equal(Number(number),i);
   assert.equal(label,(i+1)+' sur '+frames.length+' · '+title);
   assert.equal(+part,groups.findLastIndex(g=>Number(g[2])<=i),id);
   if(view==='points'&&i>0&&i<LAST_SCENE)assert.equal(+part,projectFor(i)+1,id);
  }
  for(const [,id,start] of groups)assert.equal(pages[+start],id);
  for(const project of catalogue){
   const target=view==='points'&&project.anchor==='tableau'?'maison-reseaux':project.anchor;
   assert.ok(pages.includes(target),project.title);
  }
  for(const [,src] of menu.matchAll(/<img src="([^"]+)"/g)){
   assert.ok(existsSync(new URL('.'+src,root)),src);
  }
  assert.match(menu,/aria-controls="journey-index"/);
  assert.match(menu,/<dialog id="journey-index" aria-labelledby="journey-title">/);
  assert.match(menu,/class="journey-list" aria-label="Toutes les étapes"/);
  assert.equal(menu.includes('id="rail"'),view==='chrome');
 });
}
test('le plan de la tour donne un accès direct à chaque projet, sans dupliquer les boutons d’étage',()=>{
 const html=read('dossier/index.html');
 const plan=html.match(/<nav class="tour-directory"[\s\S]*?<\/nav>/)[0];
 const links=[...plan.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]);
 assert.equal(new Set(links).size,links.length);
 assert.deepEqual(links.sort(),[...catalogue.map(p=>p.anchor),'pills','livre','redim'].sort());
 for(const {anchor} of catalogue)assert.ok(html.includes('id="'+anchor+'"'),anchor);
 assert.equal([...html.matchAll(/ data-floor="/g)].length,7);
 assert.equal([...html.matchAll(/class="lift-projects"/g)].length,1);
 for(const id of ['profile','profile-role','print-cv','contact-intro','contact-github']){
  assert.ok(html.includes('id="'+id+'"'),id);
  assert.ok(!read('dossier/dossier.mjs').includes("['"+id+"',"),id);
 }
});
