import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import catalogue from '../portfolio-assets/selection-data.mjs';
import {chapters} from '../chrome/chapters.js';
import {searchProjects} from '../portfolio-assets/project-search.mjs';
import {themeUrl} from '../portfolio-assets/theme-switch.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const pages={curseurs:'index.html',points:'points/index.html',chrome:'chrome/index.html',dossier:'dossier/index.html'};

test('Chaque parcours présente les mêmes commandes et un seul menu associé',()=>{
 const menus={curseurs:'portfolio-menu',points:'projectMenu',chrome:'chain-index',dossier:'lift-panel'};
 for(const [theme,file] of Object.entries(pages)){
  const html=read(file),bar=html.match(/<header class="portfolio-bar[\s\S]+?<\/header>/)?.[0];
  assert.ok(bar,theme);
  for(const name of ['bar-brand','theme-switch','bar-path','bar-motion','bar-games']){
   assert.equal(bar.split('class="'+name+'"').length,2,theme+' / '+name);
  }
  assert.ok(bar.includes('aria-controls="'+menus[theme]+'"'),theme);
  assert.equal(bar.includes('popovertarget="'+menus[theme]+'"'),theme!=='dossier',theme);
  assert.equal((bar.match(/data-theme-choice=/g)||[]).length,4);
  assert.equal((bar.match(/aria-current="page"/g)||[]).length,1);
  assert.doesNotMatch(bar,/bar-work|project-finder|<input|\bprojets\b/i);
  assert.match(bar,/class="bar-games" href="\/games\/"/);
  assert.equal((html.match(/<dialog class="project-finder"/g)||[]).length,1);
  const menuSource=theme==='curseurs'?read('portfolio-assets/context-menu.mjs'):html;
  assert.equal((menuSource.match(/class="find-open"/g)||[]).length,1);
  const action='Voir les projets';
  if(theme==='chrome')assert.equal(chapters[0].action,action);
  else assert.ok(html.includes(action),theme);
 }
});

test('Les liens conservent le projet et les paramètres quand le thème change',()=>{
 for(const theme of Object.keys(pages))for(const {anchor} of catalogue){
  const next=themeUrl(theme,anchor,'https://example.test/points/?v=test&theme=points#home');
  const url=new URL(next,'https://example.test/');
  assert.equal(url.hash,'#'+anchor);
  assert.equal(url.searchParams.get('theme'),theme);
  assert.equal(url.searchParams.get('v'),'test');
 }
});

test('Les titres, orthographes compactes, accents et tags donnent le bon projet',()=>{
 for(const project of catalogue){
  assert.equal(searchProjects(project.title)[0].id,project.id);
 }
 for(const query of ['Strate 3D','STRATE3D','strate-3d','  strate   3D  ']){
  assert.equal(searchProjects(query,true)[0].anchor,'strate-3d');
 }
 assert.equal(searchProjects('GreenRoom')[0].id,'green-room');
 assert.deepEqual(searchProjects('cinema'),searchProjects('cinéma'));
 assert.deepEqual(searchProjects(''),catalogue);
 assert.deepEqual(searchProjects('',true),catalogue.filter(p=>p.tags.includes('3D')));
 assert.equal(searchProjects('kikalmo')[0].id,'kikalmo');
 assert.deepEqual(searchProjects('kikalmo',true),[]);
 assert.deepEqual(searchProjects('kickalmo'),searchProjects('kikalmo'));
 assert.deepEqual(searchProjects('games'),catalogue.filter(p=>p.section==='jeux'));
 assert.deepEqual(searchProjects('Maille City'),[]);
 assert.deepEqual(searchProjects('Cubora'),[]);
 assert.deepEqual(searchProjects('XYZ-introuvable-678'),[]);
});

function preference(stored,legacy){
 const events={},media={matches:false,addEventListener:(name,fn)=>{events[name]=fn}};
 const attrs={},button={setAttribute:(key,value)=>{attrs[key]=value},addEventListener:media.addEventListener};
 const root={dataset:{}};
 const context=vm.createContext({
  matchMedia:()=>media,document:{documentElement:root,querySelector:()=>button},
  localStorage:{getItem:()=>stored,setItem:(key,value)=>{stored=value}},
  sessionStorage:{getItem:()=>legacy},addEventListener:media.addEventListener
 });
 const source=read('portfolio-assets/motion.mjs').replace('export const motion','const motion');
 const motion=vm.runInContext(source+'\nmotion;',context);
 return {media,events,attrs,root,button,motion,stored:()=>stored};
}

test('La pause partagée respecte le réglage du système sans écraser le choix manuel',()=>{
 const {media,events,attrs,root,button,motion,stored}=preference(null,null);
 const changes=[],off=motion.subscribe(value=>changes.push(value));
 assert.equal(root.dataset.motion,'active');
 events.click();
 assert.equal(stored(),'paused');
 assert.equal(attrs['aria-pressed'],'true');
 assert.equal(preference(stored()).motion.paused,true);
 events.click();
 assert.equal(stored(),'active');
 media.matches=true;
 events.change();
 assert.ok(button.disabled&&motion.paused);
 assert.equal(root.dataset.motion,'paused');
 events.click();
 assert.equal(stored(),'active');
 media.matches=false;
 events.change();
 assert.ok(!button.disabled&&!motion.paused);
 off();
 events.click();
 assert.deepEqual(changes,[true,false,true,false]);
 assert.equal(preference(null,'off').motion.paused,true);
 assert.equal(preference('active','off').motion.paused,false);
});

test('Les commandes du panorama sont accessibles hors du repère graphique',()=>{
 const tour=read('dossier/index.html');
 for(const side of ['left','right']){
  assert.match(tour,new RegExp('<button class="room-pan-'+side+'"[^>]*aria-label="[^"]+"'));
 }
 assert.ok(tour.includes('class="room-pan-hint" aria-hidden="true"'));
 assert.ok(tour.includes('<main class="dossier-layout">'));
});

test('La recherche ne montre rien avant saisie et garde la vue active à la validation',()=>{
 const control=()=>{
  const listeners={};
  return {value:'',children:[],closest:()=>null,
   focus(){document.activeElement=this},
   append(...items){this.children.push(...items)},
   replaceChildren(...items){this.children=items},
   addEventListener:(name,fn)=>{listeners[name]=fn},
   send(name,values={}){listeners[name]({target:this,preventDefault(){},stopPropagation(){},...values})}};
 };
 const finder=control(),controls={};
 finder.querySelector=selector=>controls[selector]??=control();
 finder.showModal=()=>{finder.open=true};
 finder.close=()=>{finder.open=false;finder.send('close')};
 const document=Object.assign(control(),{
  querySelector:selector=>selector==='#finder'?finder:null,createElement:control
 });
 const url=new URL('https://example.test/?theme=points');
 const events=[];
 const context=vm.createContext({
  searchProjects,document,
  location:{get href(){return url.href},get hash(){return url.hash}},
  history:{pushState:(_data,_name,hash)=>{url.hash=hash}},
  CustomEvent:class {constructor(type,values){this.type=type;Object.assign(this,values)}},
  HashChangeEvent:class {constructor(type,values){this.type=type;Object.assign(this,values)}},
  window:{dispatchEvent(event){if(event.type==='hashchange')events.push(event.newURL);return true}}
 });
 vm.runInContext(read('portfolio-assets/selection.mjs').replace(/^import .*?;/,''),context);
 const input=controls.input,results=controls['.find-results'];
 document.send('keydown',{key:'k',ctrlKey:true});
 assert.equal(finder.open,true);
 assert.equal(document.activeElement,input);
 assert.equal(results.children.length,0);
 input.value='3D';input.send('input');
 assert.ok(results.children.length>1);
 assert.equal(events.length,0);
 finder.send('keydown',{key:'ArrowDown'});
 assert.equal(document.activeElement,results.children[0]);
 document.activeElement.send('click');
 assert.equal(url.hash,'#'+searchProjects('3D')[0].anchor);
 assert.equal(finder.open,false);
 assert.equal(input.value,'');
 assert.equal(results.children.length,0);
 document.send('keydown',{key:'/',shiftKey:true});
 assert.equal(finder.open,true);
 input.value='---';input.send('input');
 assert.equal(results.children.length,0);
 input.value='Kickalmo';input.send('input');
 controls.form.send('submit');
 assert.equal(events.length,2);
 assert.equal(events.at(-1),'https://example.test/?theme=points#kikalmo');
});
