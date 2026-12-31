import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import vm from 'node:vm';
import {arcade,arcadeCardsHtml,onlineCount} from '../scripts/arcade.mjs';
import {catalogue} from '../scripts/selection.mjs';

const root=new URL('../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const portal=read('games/index.html');
const slugs=['greenroom','koban','plan-large'];

test('La salle publie les jeux du portfolio, les jeux indépendants et une seule fiche sur place',()=>{
  const base='https://egalland.github.io/games/';
  const links=[...portal.matchAll(/class="cover [^"]+" href="([^"]+)" id="([^"]+)"/g)].map(([,href,id])=>[id,new URL(href,base).href]);
  const byId=new Map(links);
  assert.equal(links.length,17);
  assert.equal(byId.size,links.length);
  assert.equal(new Set(byId.values()).size,links.length);
  assert.ok(portal.replaceAll('\r\n','\n').includes(arcadeCardsHtml));
  assert.equal(onlineCount,16);
  assert.equal((portal.match(/<\/svg>Jouer<\/span>/g)||[]).length,onlineCount);
  assert.ok(read('index.html').includes(onlineCount+' jeux en solo'));
  for(const p of catalogue.filter(p=>p.section==='jeux')){
    assert.equal(byId.get(p.id),new URL(p.href,base).href,p.title);
  }
  assert.equal(byId.get('kikalmo'),'https://kikalmo.fr/');
  assert.equal(byId.get('reliquaire'),'https://egalland.github.io/#reliquaire');
  assert.match(portal,/id="reliquaire-action"[^>]*>.*Voir la fiche/);
  assert.deepEqual(arcade.filter(g=>g.modes.includes('multi')).map(g=>g.id),
    ['green-room','solvane','koban','kikalmo','cineboom','spectra','dames-de-porcelaine']);
  assert.equal(arcade.filter(g=>g.modes.includes('solo')).length,15);
  for(const mode of ['all','solo','multi'])assert.ok(portal.includes('data-mode="'+mode+'"'));
  for(const {id,field,modes} of arcade){
    assert.ok(modes.length&&modes.every(mode=>['solo','multi','terrain'].includes(mode)),id);
    assert.equal(field,id==='reliquaire');
    assert.match(portal,new RegExp('id="'+id+'-title">[^<]+</h2>'));
  }
});

test('Les affiches et les jeux locaux de Games ont des fichiers publiables',()=>{
  for(const [,path] of portal.matchAll(/(?:src|href)="([^"#]+)(?:#[^"]*)?"/g)){
    // Site Pages indépendant, publié par le dépôt engin-dispano.
    if(path.startsWith('https:')||path==='../engin-dispano/')continue;
    const url=new URL(path,'https://egalland.github.io/games/');
    const file=url.pathname.slice(1)+(url.pathname.endsWith('/')?'index.html':'');
    assert.ok(statSync(new URL(file,root)).size>0,path);
  }
  for(const [,path] of read('games/arcade.css').matchAll(/url\(([^)]+)\)/g))
    assert.ok(statSync(new URL('games/'+path,root)).isFile(),path);
});

for(const slug of slugs)test(slug+' reste jouable à son adresse Pages avec le serveur ChatGPT',()=>{
  const path='games/'+slug+'/';
  const id=slug==='greenroom'?'green-room':slug;
  assert.equal(catalogue.find(p=>p.id===id).href,'/'+path);
  const html=read(path+'index.html');
  assert.doesNotMatch(html,/<iframe|http-equiv="refresh"/i);
  const scripts=[...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m=>m[1]);
  const source=scripts.map(src=>{
    const file=new URL(src.split('?')[0], 'https://egalland.github.io/'+path);
    assert.ok(file.pathname.startsWith('/'+path));
    return read(file.pathname.slice(1));
  }).join('\n');
  assert.ok(source.includes('https://'+id+'.emmanuel-galland117.chatgpt.site'));
  assert.ok(source.includes(slug==='greenroom'?'/api/room':'/api/game'));
});

test('les cartouches conservent leurs textes et alimentent un aperçu illustré sans vidéo',()=>{
  assert.doesNotMatch(portal,/<(?:video|audio|iframe|source)\b/i);
  assert.match(portal,/class="feature" aria-labelledby="feature-title"/);
  assert.match(portal,/aria-label="Jeu précédent"/);
  assert.match(portal,/aria-label="Jeu suivant"/);
  const cards=[...portal.matchAll(/<a class="cover [^>]+>([\s\S]+?)<\/a>/g)];
  for(const [i,game] of arcade.entries()){
    const item=cards[i][1];
    assert.ok(item.includes('class="spine"'));
    assert.ok(item.includes('class="art"'));
    assert.ok(item.includes('id="'+game.id+'-title">'+game.title+'</h2>'));
    assert.ok(item.includes('<p>'+game.summary+'</p>'));
    assert.ok(item.includes(game.genre),game.id);
    assert.ok(item.includes('id="'+game.id+'-action"'));
  }
  assert.match(read('games/arcade.js'),/motion\.paused/);
});

test('un trajet vers Jouer conserve la sélection en traversant une autre cartouche',()=>{
  const script=read('games/arcade.js');
  const handlers=script.slice(script.indexOf('function clearHover()'),script.indexOf('function reset()'));
  const selected={},other={};
  let timer,chosen;
  const context={
    active:selected,pointed:selected,hoverTimer:undefined,hoverOrigin:null,hoverX:0,hoverY:0,
    launch:{getBoundingClientRect:()=>({left:50,top:330,width:200,height:60})},
    setTimeout(run,delay){return timer={run,delay}},
    clearTimeout(){timer=undefined},
    preview(card){chosen=card}
  };
  vm.runInNewContext(handlers,context);
  context.schedulePreview(selected,{clientX:1250,clientY:720});
  context.pointed=other;
  context.schedulePreview(other,{clientX:700,clientY:720});
  const ordinary=timer.delay;
  context.schedulePreview(other,{clientX:700,clientY:540});
  assert.ok(timer.delay>ordinary);
  context.clearHover();
  assert.equal(timer,undefined);
  assert.equal(chosen,undefined);
  context.schedulePreview(other,{clientX:700,clientY:540});
  timer.run();
  assert.equal(chosen,other);
});
