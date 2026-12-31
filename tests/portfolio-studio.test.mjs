import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { catalogue } from '../scripts/selection.mjs';
import { arcade } from '../scripts/arcade.mjs';
import { publishStudios,studioHtml } from '../scripts/studio.mjs';
import { searchProjects } from '../portfolio-assets/project-search.mjs';
import panels from '../portfolio-assets/studio/panels.mjs';
import { pieces } from '../portfolio-assets/studio/fracture.mjs';

const root=new URL('../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8').replaceAll('\r\n','\n');
const present=file=>assert.ok(existsSync(new URL(file,root)),file);
const demos=['rewind','mue','fracture','folio','vigie','sti3d'];
const prefix='portfolio-assets/studio/';
const generated=new Map();
publishStudios((file,data)=>generated.set(file,data));

test('Les six démonstrations et leurs accès dans le portfolio proviennent du même catalogue',()=>{
  assert.equal(generated.size,7);
  assert.deepEqual(Object.keys(panels),demos);
  assert.ok(read('index.html').includes(studioHtml));
  for (const [file,body] of generated)assert.equal(read(file),body,file);
  for (const id of demos) {
    const item=catalogue.find(p=>p.href==='/projets/'+id+'/');
    assert.ok(item?.source?.startsWith('https://github.com/egalland/'),id);
    const page=read(item.href.slice(1)+'index.html');
    assert.match(page,/connect-src 'none'/);
    assert.ok(page.includes('data-project-anchor="'+item.anchor+'"'));
    assert.ok(page.includes('href="/#'+item.anchor+'"'));
    assert.ok(page.includes('href="'+item.source+'"'));
    assert.ok(page.includes('src="'+item.cover+'"'));
    assert.ok(panels[id].includes('href="'+item.href+'"'));
    assert.deepEqual([...page.matchAll(/data-exhibit="([^"]+)"/g)].map(m=>m[1]),demos);
    assert.equal(page.match(/aria-current="page"/g).length,1);
    assert.ok(page.includes('data-exhibit="'+id+'" aria-current="page"'));
    assert.ok(page.includes('<h1 class="st-title">'+item.title+'</h1>'));
    assert.doesNotMatch(page,/<iframe|<video|<audio|<form/);
    present(prefix+id+'.css');
    present(prefix+(id==='mue'?'robot':id)+'.mjs');
    for(const [,url] of page.matchAll(/(?:src|href)="(\/[^"]+)"/g)){
      const path=url.split(/[?#]/)[0].slice(1);
      if(path==='fracture/')continue; // Application autonome avec son propre dépôt.
      present(path+(path.endsWith('/')?'index.html':''));
    }
  }
});

test('Les données publiées se limitent aux démos et aux liens publics attendus',()=>{
  const domain='https://rewind-videoclub.emmanuel-galland117.chatgpt.site/?demo=1';
  const pages=[...generated.values()].join('\n');
  const sites=[...pages.matchAll(/https:\/\/[^"\s]+\.chatgpt\.site[^"\s]*/g)].map(m=>m[0]);
  assert.deepEqual(sites,[domain]);
  assert.ok(read('projets/fracture/index.html').includes('href="/fracture/"'));
  const all=demos.map(id=>read(prefix+(id==='mue'?'robot':id)+'.mjs')).join('\n');
  assert.doesNotMatch(all,/fetch\s*\(|WebSocket|XMLHttpRequest|chatgpt\.site|[A-Za-z]:\\Users\\/i);
  const demo=read('projets/folio/collection/inventory.js');
  const data=JSON.parse(demo.slice(demo.indexOf('{'),demo.lastIndexOf('}')+1));
  assert.equal(data.name,'Compte de démonstration');
  assert.equal(data.rows.length,8);
  assert.ok(data.rows.every(p=>/^example\d$/.test(p.k)&&!p.link&&!p.repo));
  assert.doesNotMatch(demo,/https?:\/\/|@|[A-Za-z]:\\/i);
  assert.match(read('projets/folio/collection/index.html'),/connect-src 'none'/);
  for(const kind of ['socle','compact','poly','hex','oct']){
    present(prefix+'mue/'+kind+'.jpg');
    present(prefix+'mue/'+kind+'-structure.webp');
  }
  for(const file of ['mue/mecanique.mjs','mue/three.min.js','mue/LICENSE.txt','fracture/bouquet.webp',
    'rewind/facade.webp','rewind/covers.webp','folio/prisme.svg','folio/coulisses.svg','folio/strates.svg','folio/ondes.svg'])present(prefix+file);
});

test('Chaque nouvelle fiche est recherchable, y compris les deux noms de STI3D',()=>{
  for(const id of ['solvane','mue','rewind','vigie','folio','fracture','strate-3d']){
    const p=catalogue.find(p=>p.id===id);
    assert.equal(searchProjects(p.title)[0].id,id);
    assert.ok(p.href&&p.cover&&p.source);
  }
  for(const word of ['strate3d','Strate 3D','STI 3D','sti3d'])assert.equal(searchProjects(word)[0].anchor,'strate-3d');
  assert.equal(searchProjects('Kickalmo')[0].href,'https://kikalmo.fr/');
});

test('Solvane propose le solo et le duel sur un écran, sans service distant',()=>{
  const game=arcade.find(g=>g.id==='solvane');
  assert.equal(game.href,'solvane/');
  assert.deepEqual(game.modes,['solo','multi']);
  const html=read('games/solvane/index.html'),script=read('games/solvane/game.js');
  assert.match(html,/connect-src 'none'/);
  assert.match(html,/src="game\.js"/);
  assert.doesNotMatch(script,/fetch\s*\(|WebSocket|XMLHttpRequest|\/api\/|chatgpt\.site|Joueurs en ligne/);
  assert.match(script,/Duel local/);
  assert.match(script,/Retour à Games/);
  assert.match(script,/Bestiaire/);
  const css=read('games/solvane/game.css');
  for(const [,file] of css.matchAll(/url\(([^)]+)\)/g)){
    assert.match(file,/^\.\/[a-z]+\.(?:webp|woff2)$/);
    present('games/solvane/'+file);
  }
  for(const [letter,count] of [['c',10],['s',15]]){
    for(let i=0;i<count;i++)present('games/solvane/'+letter+i+'.webp');
  }
  present('games/solvane/credits.txt');
});

test('Les éclats de Fracture recouvrent le bouquet sans perte de surface',()=>{
  const seeds=[1,2,202625,202626,202627,202628];
  for(const seed of seeds){
    const tiles=pieces(seed);
    assert.equal(tiles.length,30);
    let area=0;
    for(const {poly} of tiles){
      assert.ok(poly.length>=3);
      let twice=0;
      for(const [i,[x,y]] of poly.entries()){
        const [u,v]=poly[(i+1)%poly.length];
        assert.ok(x>=0&&x<=960&&y>=0&&y<=720);
        twice+=x*v-u*y;
      }
      assert.ok(twice>0);
      area+=twice/2;
    }
    assert.ok(Math.abs(area-960*720)<1e-6);
  }
  assert.notDeepEqual(pieces(1),pieces(2));
});
