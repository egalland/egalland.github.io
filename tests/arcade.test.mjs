import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,statSync} from 'node:fs';
import {catalogue} from '../scripts/selection.mjs';

const root=new URL('../',import.meta.url);
const read=file=>readFileSync(new URL(file,root),'utf8');
const portal=read('games/index.html');
const slugs=['greenroom','koban','plan-large'];

test('La salle propose les trois jeux et leurs adresses sur le portfolio',()=>{
  const links=[...portal.matchAll(/class="cover [^"]+" href="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(links,slugs.map(slug=>slug+'/'));
  assert.ok(read('index.html').includes('href="/games/"'));
  for(const match of portal.matchAll(/(?:src|href)="([^"#]+)"/g)){
    if(match[1].startsWith('https:'))continue;
    assert.ok(statSync(new URL('games/'+match[1],root)).size>0||match[1].endsWith('/'));
  }
  for(const match of read('games/arcade.css').matchAll(/url\(([^)]+)\)/g))
    assert.ok(statSync(new URL('games/'+match[1],root)).isFile());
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
