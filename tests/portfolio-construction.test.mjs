import test from 'node:test';
import assert from 'node:assert/strict';
import {ScrollConstruction} from '../portfolio-assets/themes/construction.mjs';
import {buildingBlocks,blueprint,Ink} from '../portfolio-assets/themes/construction-parts.mjs';

test('la construction prend les éléments du premier écran et les projets ajoutés, sans doublons',()=>{
 const nodes=['.hero-copy h1','.hero-copy .eyebrow','.hero-art','.hero-copy .actions > a',
   '.arcade-banner','.work-subjects > a','.related-piece','.open-arcade','.editable']
   .map(selector=>({selector}));
 const child={selector:'.editable',parentElement:nodes[6]};
 const main={querySelectorAll(list){
   const selectors=list.split(',');
   return [...nodes,child].filter(node=>selectors.includes(node.selector));
 }};
 assert.deepEqual(buildingBlocks(main,()=>true),nodes);
 assert.deepEqual(buildingBlocks(main,node=>node!==nodes[6]),[...nodes.slice(0,6),...nodes.slice(7),child]);
});

test('la saisie des titres et le montage des contrôles suivent deux parcours distincts',()=>{
 const block=(tag,{hero=false,form=false}={})=>({
   matches:list=>list.split(',').includes(tag),
   closest:()=>hero?{}:null,
   querySelector:()=>form?{}:null,
   querySelectorAll:()=>[],
   children:[{},{}]
 });
 const title=blueprint(block('h1',{hero:true}));
 const demo=blueprint(block('.project-window',{form:true}));
 const link=blueprint(block('a[href]',{hero:true}));
 assert.ok(title.type&&!title.live);
 assert.ok(title.priority>link.priority);
 assert.ok(link.live&&!link.type);
 assert.ok(demo.live&&!demo.type);
 for(const tag of ['.tags','.project-window','.inktober-board']){
   assert.ok(blueprint(block(tag)).type,tag+' doit garder la frappe d’origine');
 }
 assert.equal(demo.parts.length,2);
 const unit={...demo,el:{dataset:{}},letters:[]};
 const construction=Object.create(ScrollConstruction.prototype);
 const worker={job:{unit,task:'create'},cursor:{trail:[]},node:{}};
 construction.geometry=()=>{};construction.details=()=>{};
 construction.finish(worker);
 assert.equal(unit.stage,'done');
 assert.equal(unit.eligible,false);
 assert.equal(worker.job,null);
});

test('la dernière pièce du calendrier et des cartes devient entièrement visible',()=>{
 const construction=Object.create(ScrollConstruction.prototype);
 for(const length of [1,2,4,6,32]){
   const parts=Array.from({length},()=>({style:{setProperty(name,value){
     assert.equal(name,'--part-progress');this.progress=Number(value);
   }}}));
   const unit={parts};
   construction.details(unit,0);
   assert.ok(parts.every(part=>part.style.progress===0));
   construction.details(unit,.42);
   if(length>1)assert.ok(parts[0].style.progress>parts.at(-1).style.progress);
   construction.details(unit,1);
   assert.ok(parts.every(part=>part.style.progress===1));
 }
});

test('la frappe préserve le texte et retire le masque de la ligne terminée',()=>{
 const ink=Object.create(Ink.prototype);
 ink.unwritten=new Set();
 const createRecord=(data,start)=>{
   const text={data,length:data.length};
   const range={startOffset:0,setStart(node,offset){assert.equal(node,text);this.startOffset=offset;}};
   ink.unwritten.add(range);
   return {text,range,start,end:start+data.length};
 };
 const first=createRecord('Emmanuel',0),last=createRecord('Galland.',8);
 const unit={textRecords:[first,last],letters:[first,last].flatMap(({text})=>
   Array.from(text.data,(_,i)=>({text,offset:i+1})))};
 ink.write(unit,4);
 assert.equal(first.range.startOffset,4);
 assert.equal(last.range.startOffset,0);
 ink.write(unit,10);
 assert.ok(!ink.unwritten.has(first.range));
 assert.equal(last.range.startOffset,2);
 ink.write(unit,16);
 assert.equal(ink.unwritten.size,0);
 assert.equal(first.text.data+last.text.data,'EmmanuelGalland.');
});

test('un geste suspendu sur ordinateur reprend dans les limites du téléphone',()=>{
 const original=globalThis.window;
 try{
   globalThis.window={innerWidth:360,scrollY:900};
   const c=Object.create(ScrollConstruction.prototype);
   const style={setProperty(key,value){this[key]=value;}};
   const unit={state:'create',dx:40,scatter:{x:40},suspended:{source:{x:40}},el:{style}};
   Object.assign(c,{layoutWidth:1440,units:[unit]});
   c.refreshLayout();
   assert.equal(unit.dx,10);
   assert.equal(unit.suspended.source.x,10);
   assert.equal(unit.scatter.x,10);
   assert.equal(style['--build-x'],'10.00px');
   c.refreshLayout();
   assert.equal(unit.dx,10);
 }finally{globalThis.window=original}
});
