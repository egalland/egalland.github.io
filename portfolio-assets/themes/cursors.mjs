import {createRobotLife,paintRobot} from './robot-life.mjs?v=ideas1';
import {ScrollConstruction} from './construction.mjs?v=atelier1';
import {startEditorPointer} from './editor-pointer.mjs?v=nav2';
let completed=new WeakSet();
export function start({reduced=false,resume=false,replay=false,accept=()=>true,readableOnEntry=()=>false,cursorCount=12,maxWorkers=cursorCount,resizeWindows=true,frameInterval=0,maxDpr=2,clipFrame=null,idleWhenEmpty=false}={}){
// Le chargement du module peut avoir dépassé le délai de démarrage. Si
// le texte est déjà affiché, le laisser en place comme après une pause.
if(replay)completed=new WeakSet();
else if(!clipFrame&&!document.documentElement.hasAttribute('data-build-boot'))resume=true;
const abort=new AbortController();const on=(target,type,handler,options={})=>target.addEventListener(type,handler,{...options,signal:abort.signal});

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const routes=!clipFrame&&$('.cursor-routes');
let routesVisible=false;
const updateRoutes=()=>{if(routes)routes.classList.toggle('routes-live',routesVisible&&!reduced&&!document.hidden);};
const routeObserver=routes&&!reduced?new IntersectionObserver(([entry])=>{
  routesVisible=entry.isIntersecting;updateRoutes();
}):null;
if(routeObserver)routeObserver.observe(routes);
const canvas=document.createElement('canvas');canvas.id='motion';canvas.dataset.engine='curseurs';canvas.setAttribute('aria-hidden','true');document.body.append(canvas);const ctx=canvas.getContext('2d');
const paused=reduced,count=cursorCount,showOutlines=true,showTrails=true;
let width=innerWidth,height=innerHeight,last=0,clock=0,raf=0,hidden=document.hidden;
const colors=['#7faaff','#ec8aaa','#a59af2','#7bc9af','#e7bd74','#8dd2ef','#d49feb'];
const names=['Interface','Données','Code','Automatisation','Idées','Mouvement','Projets'];
// Les pointeurs libres suivent uniquement les visuels. Les contrôles gardent leur curseur natif.
const items=$$('.hero-art,.project-window,.lab-art,.inktober-board,.piece-art').filter(el=>!el.querySelector('input,button'));
let mouse=null;
on(window,'pointermove',ev=>{mouse=ev.pointerType==='mouse'?{x:ev.clientX,y:ev.clientY}:null},{passive:true});
on(document,'pointerleave',()=>{mouse=null});
on(window,'blur',()=>{mouse=null});
// Even a small mobile crew includes quick, measured and slower pointers.
const firstPace = Math.floor(Math.random()*3);
const paceOrder = Math.random()<.5 ? 1 : 2;
const cursors = Array.from({length:24}, (_,i) => {
  const band = (firstPace + i*paceOrder)%3;
  return {
    x:Math.random()*width, y:Math.random()*height, tx:0, ty:0,
    phase:Math.random()*Math.PI*2, speed:.76 + band*.21 + Math.random()*.12,
    size:.92 + Math.random()*.16, target:-1, timer:0,
    trail:[], color:colors[i%colors.length]
  };
});
function resize(){width=innerWidth;height=innerHeight;const dpr=Math.min(devicePixelRatio||1,maxDpr);canvas.width=width*dpr;canvas.height=height*dpr;canvas.style.width=width+'px';canvas.style.height=height+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}resize();on(window,'resize',resize);
function visibleItems(){return items.map((el,i)=>({el,i,r:el.getBoundingClientRect()})).filter(o=>o.r.bottom>110&&o.r.top<height-95&&o.r.width>88&&!o.el.closest('.construction-unit:not([data-construction="done"])'))}
function pathCursor(c,i,showLabel){ctx.save();ctx.translate(c.x,c.y);ctx.rotate(Math.sin(clock*.3+c.phase)*.08);ctx.save();ctx.scale(c.size,c.size);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(3.2,15);ctx.lineTo(7,10.6);ctx.lineTo(12.4,10.5);ctx.closePath();ctx.fillStyle=c.color;ctx.strokeStyle='#09090b';ctx.lineWidth=1.1;ctx.fill();ctx.stroke();ctx.restore();if(showLabel&&i===0&&width>840&&c.x<width-102&&c.y<height-48){ctx.font='8px Inter,Arial';const name=names[i];const tw=ctx.measureText(name).width;ctx.fillStyle=c.color;ctx.fillRect(12,15,tw+12,16);ctx.fillStyle='#101018';ctx.fillText(name,18,26)}ctx.restore()}
function outline(r,color,i){if(r.top<75||r.bottom>height-55)return;ctx.strokeStyle=color;ctx.globalAlpha=.4;ctx.lineWidth=.75;ctx.strokeRect(r.x-3,r.y-3,r.width+6,r.height+6);ctx.globalAlpha=.8;for(const [x,y] of [[r.x-5,r.y-5],[r.right+1,r.y-5],[r.x-5,r.bottom+1],[r.right+1,r.bottom+1]]){ctx.fillStyle='#0c0c10';ctx.fillRect(x,y,4,4);ctx.strokeRect(x,y,4,4)}if(width>700&&i<2){ctx.fillStyle=color;ctx.fillRect(r.x-3,r.y-17,80,14);ctx.fillStyle='#0b0b11';ctx.font='7px monospace';ctx.fillText(Math.round(r.width)+' × '+Math.round(r.height),r.x+3,r.y-7)}ctx.globalAlpha=1}
let visibleCache=[],nextMeasure=0,lastPaint=0;
const life=createRobotLife();
function frame(ts){
  if(paused||hidden){raf=0;return}
  if(frameInterval&&ts-lastPaint<frameInterval){raf=requestAnimationFrame(frame);return;}lastPaint=ts;
  // The first callback can carry a frame timestamp just before start().
  const elapsed=Math.max(0,Math.min((ts-last)/1000,1)),dt=Math.min(elapsed,.05);last=ts;clock+=elapsed;
  ctx.clearRect(0,0,width,height);ctx.save();if(clipFrame)clipFrame(ctx,width,height);
  const n=width<700?Math.min(count,6):count;
  construction.update(elapsed,{width,height,count:n,resizing:!!resizeJob,showOutlines,enabled:true});
  if(resizeWindows)updateCursorResize(Math.min(elapsed,.05)*Math.min(1.4,construction.animationRate||1));
  const working=!!resizeJob||construction.team.some(worker=>worker.job)||construction.units.some(u=>u.eligible&&u.stage!=='done');
  // La dernière pose peut rendre visible le premier visuel juste après la
  // mesure. Vérifier ce nouveau cadre avant de laisser le moteur au repos.
  if(clock>=nextMeasure||(!working&&!visibleCache.length)){
    visibleCache=visibleItems();nextMeasure=clock+.12;
  }
  const free=working||!visibleCache.length?0:Math.min(n,width<700?1:3,visibleCache.length+1);
  // Les légendes restent dans l’illustration d’accueil. Sur les projets, les
  // pointeurs silencieux ne passent ni sur le texte ni sur les liens voisins.
  const scene=width>840?visibleCache.filter(o=>o.el.matches('.hero-art')):[];
  life.update(clock,scene,free,working||!!clipFrame);
  ctx.beginPath();ctx.rect(0,width<=720?54:64,width,height);ctx.clip();
  for(let i=0;i<n;i++){
    const c=cursors[i];
    // The two builders belong to the resize choreography while holding a window.
    if((resizeJob&&i<2)||construction.owns(i))continue;
    if(i>=free){c.timer=0;c.trail.length=0;continue}
    c.timer-=dt*c.speed;
    // Répartir les trois pointeurs sur les bords, y compris si un seul visuel est présent.
    const o=visibleCache[i%visibleCache.length];
    const hero=o.el.matches('.hero-art');
    const action=hero&&life.pose(i,clock,scene,width,height);
    const r=o.r;
    if(action){c.tx=action.x;c.ty=action.y}
    else{
      const progress=.5+.38*Math.sin(clock*.53*c.speed+c.phase);
      const side=i%3;
      c.tx=side===1?r.right-20:side===2?r.left+9:r.left+progress*r.width;
      c.ty=side===0?r.top+10:Math.max(78,Math.min(height-35,r.top+progress*r.height));
    }
    if(c.target!==o.i||!c.trail.length||Math.hypot(c.x-c.tx,c.y-c.ty)>Math.max(height*.48,320)){
      c.x=c.tx;c.y=c.ty;c.target=o.i;c.timer=1;c.trail.length=0;
    }
    if(mouse&&Math.min(Math.hypot(mouse.x-c.tx,mouse.y-c.ty),Math.hypot(mouse.x-c.x,mouse.y-c.y))<105){c.trail.length=0;continue}
    const ease=1-Math.exp(-(action?5.5:3.2)*dt*c.speed);c.x+=(c.tx-c.x)*ease;c.y+=(c.ty-c.y)*ease;
    ctx.save();
    if(!hero){ctx.beginPath();ctx.rect(r.left-6,r.top-6,r.width+12,r.height+12);ctx.clip()}
    c.trail.push({x:c.x,y:c.y});if(c.trail.length>15)c.trail.shift();
    if(showTrails){ctx.beginPath();c.trail.forEach((p,j)=>j?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.strokeStyle=c.color;ctx.globalAlpha=.1;ctx.lineWidth=1;ctx.stroke();ctx.globalAlpha=1}
    if(hero&&!action&&showOutlines&&i===0&&Math.sin(clock*.8)>.88&&o.r.width>155&&o.r.height>100&&!(resizeJob&&(resizeJob.panel.el===o.el||resizeJob.panel.el.contains(o.el))))outline(o.r,c.color,i);
    pathCursor(c,i,hero&&!action?.text);if(action)paintRobot(ctx,c,action,width);
    ctx.restore();
  }
  ctx.restore();
  if(idleWhenEmpty&&!working&&construction.measuredAt>=0&&!visibleCache.length){raf=0;return;}
  raf=requestAnimationFrame(frame);
}
function start(){if(!raf&&!paused&&!hidden){last=performance.now();raf=requestAnimationFrame(frame)}}
// Scrolling reveals a window; the builders then resize it on their own timeline.
// Its size is written ONLY during a held drag, never as a function of scroll progress.
const cursorWindows=$$('.hero-art, .project-window, .lab-card').filter(el=>accept(el)&&!el.matches('a')&&!el.querySelector('a,button,input,textarea,select,summary')).map(el=>{
  el.classList.add('cursor-window');
  return {el,scale:1,done:reduced,eligible:false};
});
const resizeOverlay=document.createElement('div');
resizeOverlay.className='resize-choreography';resizeOverlay.hidden=true;resizeOverlay.setAttribute('aria-hidden','true');
resizeOverlay.innerHTML=`<div class="resize-selection"><span class="resize-measure"></span>${Array.from({length:8},(_,i)=>`<i class="resize-handle handle-${i}"></i>`).join('')}</div>${['Interface','Mouvement'].map((name,i)=>`<div class="resize-cursor builder-${i}"><span class="grab-ring"></span><svg viewBox="-3 -3 28 32"><path transform="scale(${cursors[i].size})" d="M0 0L5 21L10 14L19 13Z"/></svg><span class="builder-name">${name}</span></div>`).join('')}`;
document.body.append(resizeOverlay);
const selection=resizeOverlay.querySelector('.resize-selection');
const measure=resizeOverlay.querySelector('.resize-measure');
const builders=[...resizeOverlay.querySelectorAll('.resize-cursor')];
let resizeJob=null,resizeCooldown=.45;
function smallWindowScale(){return innerWidth<=700?.92:.83}
function setWindowScale(panel,value){panel.scale=value;panel.el.style.setProperty('--window-scale',value.toFixed(5))}
function restoreWindows(saved){
  for(const panel of cursorWindows){
    const unit=construction.units.find(unit=>unit.el===panel.el);
    const record=saved[unit?.key];
    panel.done=!resizeWindows||reduced||unit?.incident==='flip'||record?.resizeDone===true||[...panel.el.querySelectorAll('input')].some(input=>input.value.trim());
    panel.el.dataset.resizeState=panel.done?'done':'waiting';
    const scale=typeof record?.scale==='number'?Math.max(.65,Math.min(1,record.scale)):smallWindowScale();
    setWindowScale(panel,panel.done?1:scale);
  }
}
function finishCursorResize(completed=true){
  if(!resizeJob)return;
  const panel=resizeJob.panel;
  panel.done=completed;panel.el.dataset.resizeState=completed?'done':'waiting';
  panel.el.classList.remove('window-resizing');
  resizeJob=null;resizeOverlay.hidden=true;resizeCooldown=.25;
  cursors.slice(0,2).forEach(c=>{c.trail=[];c.timer=0});
}
const clamp01=v=>Math.max(0,Math.min(1,v));
const smoothStep=v=>{const t=clamp01(v);return t*t*(3-2*t)};
function windowCorners(r){return [{x:r.left,y:r.top},{x:r.right,y:r.bottom}]}
function updateCursorResize(dt){
  if(reduced)return;
  resizeCooldown=Math.max(0,resizeCooldown-dt);
  const navBottom=width<=720?54:64;
  for(const panel of cursorWindows){
    if(panel.done||!construction.ready(panel.el)){panel.eligible=false;continue;}
    const r=panel.el.getBoundingClientRect();
    panel.rect=r;
    panel.eligible=r.top>navBottom&&r.top<height*.78&&r.bottom>navBottom+60;
    // Keep completed geometry when scrolling out of and back into view.
  }
  if(!resizeJob&&!resizeCooldown&&!construction.owns(0)&&!construction.owns(1)){
    const next=cursorWindows.filter(p=>!p.done&&p.eligible).sort((a,b)=>Math.abs((a.rect.top+a.rect.bottom)/2-height*.5)-Math.abs((b.rect.top+b.rect.bottom)/2-height*.5))[0];
    if(next){
      resizeJob={panel:next,phase:'approach',elapsed:0,approachDuration:.47/Math.min(cursors[0].speed,cursors[1].speed),startScale:next.scale,from:cursors.slice(0,2).map(c=>({x:c.x,y:c.y}))};
      next.el.classList.add('window-resizing');resizeOverlay.hidden=false;
    }
  }
  if(!resizeJob)return;
  const job=resizeJob,panel=job.panel;
  let rect=panel.el.getBoundingClientRect();
  if(rect.bottom<navBottom||rect.top>height){finishCursorResize(false);return}
  resizeOverlay.hidden=false;
  job.elapsed+=dt;
  if(job.phase==='approach'&&job.elapsed>=job.approachDuration){job.phase='grip';job.elapsed=0}
  else if(job.phase==='grip'&&job.elapsed>=.3){job.phase='drag';job.elapsed=0}
  else if(job.phase==='drag'&&job.elapsed>=1.15){job.phase='release';job.elapsed=0;setWindowScale(panel,1);rect=panel.el.getBoundingClientRect()}
  else if(job.phase==='release'&&job.elapsed>=.5){finishCursorResize();return}
  if(job.phase==='drag'){
    const p=smoothStep(job.elapsed/1.15);
    setWindowScale(panel,job.startScale+(1-job.startScale)*p);
    rect=panel.el.getBoundingClientRect();
    nextMeasure=0;
  }
  const corners=windowCorners(rect);
  corners.forEach((point,i)=>{
    const c=cursors[i];
    if(job.phase==='approach'){
      const t=smoothStep(job.elapsed*c.speed/.72);
      c.x=job.from[i].x+(point.x-job.from[i].x)*t;c.y=job.from[i].y+(point.y-job.from[i].y)*t;
    }else{c.x=point.x;c.y=point.y}
    // The arrow tip and the handle share exactly the same viewport coordinates.
    builders[i].style.transform=`translate3d(${c.x}px,${c.y}px,0)`;
  });
  resizeOverlay.dataset.phase=job.phase;panel.el.dataset.resizeState=job.phase;
  selection.style.left=rect.left+'px';selection.style.top=rect.top+'px';
  selection.style.width=rect.width+'px';selection.style.height=rect.height+'px';
  const label=job.phase==='drag'?'AGRANDISSEMENT':job.phase==='release'?'EN PLACE':'SÉLECTION';
  measure.textContent=`${label}  ${Math.round(rect.width)} × ${Math.round(rect.height)}`;
  resizeOverlay.classList.toggle('hide-selection',!showOutlines);
}
on(window,'resize',()=>{
  construction.refreshLayout();nextMeasure=0;start();
  // The running drag keeps its scale; its two targets are measured each frame.
  if(paused)construction.revealAll();
},{passive:true});
const layoutObserver=new ResizeObserver(()=>{
  construction.refreshLayout();nextMeasure=0;start();
});
on(window,'scroll',()=>{
  nextMeasure=0;if(!raf)construction.measuredAt=-1;start();
  if(paused){ctx.clearRect(0,0,width,height);resizeOverlay.hidden=true;construction.hideCursors()}
},{passive:true});
const construction=new ScrollConstruction({cursors,reduced,completed,accept,maxWorkers,onReveal(el){const panel=cursorWindows.find(panel=>panel.el===el);if(panel){if(resizeJob?.panel===panel)finishCursorResize();setWindowScale(panel,1);panel.done=true;panel.el.dataset.resizeState='done'}}});
const memoryKey='portfolio-curseur:construction:v2';
let saved={};
// Une arrivée sur l’accueil rejoue le montage. Un retour par l’historique
// ou une reprise de lecture conserve les éléments déjà posés.
const home=['','#home','#main'].includes(location.hash);
const back=performance.getEntriesByType('navigation')[0]?.type==='back_forward';
if(!clipFrame&&!replay&&(resume||back||!home)){
  try{saved=JSON.parse(sessionStorage.getItem(memoryKey))||{}}catch{}
  for(const unit of construction.units)if(saved[unit.key]?.built)construction.reveal(unit);
}
restoreWindows(saved);
function remember(){
  if(reduced||clipFrame)return;
  const state={};
  for(const unit of construction.units){
    if(unit.state!=='done')continue;
    completed.add(unit.el);
    const panel=cursorWindows.find(panel=>panel.el===unit.el);
    state[unit.key]=panel?{built:true,scale:panel.scale,resizeDone:panel.done}:{built:true};
  }
  try{sessionStorage.setItem(memoryKey,JSON.stringify(state))}catch{}
}
on(window,'pagehide',remember);
const requested=!home&&document.getElementById(location.hash.slice(1));
for(const unit of construction.units){
  const rect=resume||back&&!replay?unit.el.getBoundingClientRect():null;
  const direct=requested&&(requested===unit.el||requested.contains(unit.el)&&requested.matches('article,.lab-card,#contact,#about'));
  if(direct||readableOnEntry(unit.el)||unit.el.contains(document.activeElement)||(rect&&rect.bottom>0&&rect.top<innerHeight))construction.reveal(unit,true);
}
if(paused)construction.revealAll();
else{
  layoutObserver.observe(document.querySelector('main'));
  start();
}

 on(document,'visibilitychange',()=>{hidden=document.hidden;updateRoutes();if(hidden){cancelAnimationFrame(raf);raf=0}else start()});
 if(!clipFrame && document.documentElement.dataset.theme==='curseurs')startEditorPointer({signal:abort.signal,reduced});
 document.documentElement.dataset.cursorEngine='active';
 return {stop(){
  abort.abort();cancelAnimationFrame(raf);raf=0;layoutObserver.disconnect();routeObserver?.disconnect();if(routes)routes.classList.remove('routes-live');
  remember();
  construction.destroy();resizeOverlay.remove();canvas.remove();
  for(const panel of cursorWindows){panel.el.classList.remove('cursor-window','window-resizing');panel.el.style.removeProperty('--window-scale');delete panel.el.dataset.resizeState;}
  delete document.documentElement.dataset.cursorEngine;
 }};
}
