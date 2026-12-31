import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const origin='https://egalland.github.io';
const calendar=JSON.parse(fs.readFileSync(root+'inktober-2026/calendar.json'));
const registry=JSON.parse(fs.readFileSync(root+'inktober-2026/projects.json')).projects;
const estimates=JSON.parse(fs.readFileSync(root+'inktober-2026/metrics-sources.json')).projects;
function page(route){return fs.readFileSync(path.join(root,route,'index.html'),'utf8')}
const projectPages=new Map([[17,'engin-dispano'],[24,'four-en-route'],[25,'fracture']]);
const live=process.argv.includes('--live');
async function checkPublic(route,localSource){
 const response=await fetch(new URL(route,origin),{signal:AbortSignal.timeout(15000),redirect:'error'});
 assert.equal(response.status,200,route);
 const html=(await response.text()).replaceAll('\r\n','\n').trim();
 if(localSource)assert.equal(html,localSource.replaceAll('\r\n','\n').trim(),route+' déploiement');
 else{
  assert.match(html,/<title>[^<]+<\/title>/i,route);
  assert.doesNotMatch(html,/http-equiv="refresh"|Page not found|Sign in required/i,route);
 }
}
function checkRedirect(route,target,independent=false){
 const source=page(route);
 assert(source.includes('rel="canonical"'),route+' canonical');
 const script=source.match(/<script>(.*?)<\/script>/s)?.[1];assert(script,route+' redirect script');
 let actual;
 const location={origin,search:'?room=salon%20test&x=1',hash:'#exemple',replace(value){actual=value}};
 vm.runInNewContext(script,{URL,location});
 const wanted=new URL(target,origin);wanted.search=location.search;wanted.hash=location.hash;
 assert.equal(actual,wanted.href,route+' query and hash');
 if(!independent)assert(fs.existsSync(path.join(root,new URL(target,origin).pathname,'index.html')),route+' target exists');
 if(target==='/#reliquaire'){
  location.hash='';vm.runInNewContext(script,{URL,location});
  wanted.hash='#reliquaire';assert.equal(actual,wanted.href);
  assert.match(page(''),/id="reliquaire"/);
 }
}
const aliases={pomme:'one-more-thing',miniature:'micro-habitudes',cactus:'cactocalypse',claque:'ghost-slap',ogre:'le-garde-du-pont',compost:'carnet-du-compost',belier:'astre-brut',mystique:'archives-du-voile'};
for(const [old,current] of Object.entries(aliases))checkRedirect(old,'/'+current+'/');
assert.deepEqual(registry.map(p=>p.day),Array.from({length:31},(_,i)=>i+1));
assert.equal(registry.length,calendar.days.length);
assert.deepEqual(registry.filter(p=>p.pagesRepository).map(p=>p.day),[...projectPages.keys()]);
const routes=new Set();
for(const row of calendar.days){
 const project=registry.find(p=>p.day===row.day);assert(project,row.appTitle+' registry');
 const number=String(row.day).padStart(2,'0');
 if(live)await checkPublic('/'+number+'/',page(number));
 if(row.day===2){
  assert.equal(project.publicInfoUrl,origin+'/#reliquaire');
  assert.equal(project.hosting,'server');assert.ok(project.hostingReason);
  assert.equal(row.appUrl,project.publicInfoUrl);assert.ok(!project.hostedUrl);
  checkRedirect(number,'/#reliquaire');continue;
 }
 if(row.appUrl.startsWith(origin+'/')){
  const route=new URL(row.appUrl).pathname;
  assert.equal(route,'/'+project.path+'/');
  checkRedirect(number,route,project.pagesRepository);
  if(live&&!routes.has(route)&&project.hosting==='github-pages')await checkPublic(route);
  routes.add(route);
  if(project.pagesRepository){
   // Ces applications sont publiées par leur dépôt Pages, en dehors du dépôt du portfolio.
   assert.equal(project.path,projectPages.get(row.day));
   assert.equal(project.repository,'egalland/'+project.path);
   assert.equal(row.repoUrl,'https://github.com/'+project.repository);
   assert.equal(project.hostedUrl,row.appUrl);
   assert.match(project.sourceCommit,/^[0-9a-f]{40}$/);
   assert.ok(!fs.existsSync(path.join(root,route,'index.html')),route+' doit rester gérée par son propre dépôt');
   continue;
  }
  assert(fs.existsSync(path.join(root,route,'index.html')),row.appTitle+' page exists');
  if(project.hosting==='github-pages')assert(!/http-equiv="refresh"/i.test(page(route)),row.appTitle+' is autonomous');
 }else{assert.equal(project.hosting,'server');assert(project.hostingReason,row.appTitle+' hosting reason');}
}
for(const slug of ['atelier-heros','priorites-fragiles']){
 const source=page(slug);
 for(const match of source.matchAll(/(?:src|href)="([^"#]+)"/g)){
  const value=match[1];if(/^(?:https?:|data:)/.test(value))continue;
  const url=new URL(value,origin+'/'+slug+'/');
  assert(fs.existsSync(path.join(root,url.pathname)),slug+' dependency '+value);
 }
 const js=fs.readFileSync(root+slug+'/app.js','utf8');assert(js.includes('localStorage'));
 assert(!/fetch\(['"]\/api\//.test(js),slug+' no server API');
}
const catalog=JSON.parse(fs.readFileSync(root+'atelier-heros/assets/body-catalog.json'));
for(const body of catalog)assert(fs.existsSync(root+'atelier-heros/assets/'+body.file),body.file);
for(const item of estimates){
 const row=calendar.days.find(r=>r.day===item.day);
 assert.equal(row.vibeBasis,'estimated');assert.equal(row.vibeObservedSeconds,null);
 assert.equal(row.vibeMinutes,item.vibeMinutes);assert.equal(row.devMinutes,item.developerHours*60);
 assert(item.evidence&&item.scope);
}
console.log(`PASS: ${calendar.days.length} registry entries, named routes, historical redirects with query/hash, autonomous apps, sprite dependencies and estimate provenance.`);
