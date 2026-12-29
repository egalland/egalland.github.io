'use strict';
import {scatteredPose,placementPose} from './choreography.mjs?v=scroll-physics1';
import {buildingBlocks,blueprint,controls,Ink,ribbonGuide} from './construction-parts.mjs?v=atelier1';

// Draw, write, then carry the built unit into place with momentum and occasional mishaps.
// Original text nodes are restored after typing, so controls keep their own data.
export class ScrollConstruction {
  constructor({cursors,reduced,onReveal,completed=new WeakSet(),accept=()=>true,maxWorkers=cursors.length}) {
    this.cursors=cursors;this.reduced=reduced;this.onReveal=onReveal;this.abort=new AbortController();
    this.clock=0;this.delay=0;this.measuredAt=-1;this.units=[];this.team=[];
    this.layoutWidth=window.innerWidth;
    this.scrollY=window.scrollY;this.scrollingUp=false;this.upwardPass=0;this.adjustmentsLeft=0;
    this.overlay=document.createElement('div');this.overlay.className='construction-team';
    this.overlay.setAttribute('aria-hidden','true');document.body.append(this.overlay);
    this.ink=new Ink();
    buildingBlocks(document.querySelector('main'),accept).forEach((el,index)=>{
      const plan=blueprint(el);
      if(plan.ribbon)plan.guide=ribbonGuide(plan.ribbon);
      for(const part of plan.parts)part.classList.add('construction-detail');
      el.classList.add('construction-unit');
      if(plan.live)el.dataset.buildLive='';
      const sample=(el.querySelector('h3,.window-title')||(el.matches('.tags,.actions,.project-links')&&el.firstElementChild)||el).textContent.replace(/\s+/g,' ').trim();
      const key=index+'-'+Array.from(sample).reduce((hash,ch)=>Math.imul(hash,31)+ch.charCodeAt(0)|0,0).toString(36);
      this.units.push({el,index,key,...plan,dx:0,dy:0,angle:0,state:'waiting',stage:'create',owner:null,rect:null,textRecords:[],letters:[],written:0,adjustedPass:-1});
    });
    const roles=[['Cadres','create','#89afff'],['Texte','write','#ed9fbe'],['Placement','place','#8ad2b5'],['Structure','create','#e6bb77'],['Contenu','write','#b7a3ee'],['Alignement','place','#8acbd7']];
    const crewSize=Math.min(cursors.length,maxWorkers);
    for(let i=0;i<crewSize;i++){
      const [name,role,color]=roles[i%roles.length];
      const node=document.createElement('div');node.className='construction-worker';node.dataset.role=role;
      node.style.setProperty('--worker-color',color);node.hidden=true;
      node.innerHTML=`<div class="construction-frame"><span class="construction-caption"></span><i></i><i></i><i></i><i></i></div><div class="construction-caret"></div><div class="construction-pointer"><span class="construction-grip"></span><svg viewBox="-3 -3 28 32"><path transform="scale(${cursors[i].size ?? 1})" d="M0 0L5 21L10 14L19 13Z"/></svg><span class="construction-name">${name}</span></div>`;
      this.overlay.append(node);
      this.team.push({node,role,frame:node.querySelector('.construction-frame'),caption:node.querySelector('.construction-caption'),caret:node.querySelector('.construction-caret'),pointer:node.querySelector('.construction-pointer'),cursor:cursors[i],job:null});
    }
    // At most two exceptional incidents over the whole page, never on every block.
    const pick=items=>items[Math.floor(Math.random()*items.length)];
    const flip=pick(this.units.filter(u=>!u.live&&u.el.matches('.project-window,.lab-card')));
    const drop=pick(this.units.filter(u=>u.el.matches('.section-marker,.skill-line')));
    // Une rotation de 180° déborderait sur les liens quand la fiche est étroite.
    if(flip&&window.innerWidth>760)flip.incident='flip';if(drop)drop.incident='drop';
    this.reset();
    delete document.documentElement.dataset.buildBoot;
    // Un clic ou une tabulation prend la main, même pendant le tout premier tracé.
    const interact=event=>{
      const control=event.target.closest(controls);
      if(!control)return;
      const unit=this.units.find(u=>u.live&&u.el.contains(control));
      if(unit&&unit.state!=='done')this.reveal(unit,true);
    };
    for(const name of ['focusin','pointerdown','click']){
      document.addEventListener(name,interact,{capture:true,signal:this.abort.signal});
    }
    window.addEventListener('beforeprint',()=>this.revealAll(),{signal:this.abort.signal});
    for(const unit of this.units)if(completed.has(unit.el))this.reveal(unit);
  }
  destroy(){
    this.abort.abort();this.revealAll();this.ink.destroy();this.overlay.remove();
    for(const unit of this.units){
      unit.el.classList.remove('construction-unit');
      for(const key of ['construction','buildLive','drawProgress','written','textLength','incident'])delete unit.el.dataset[key];
      for(const key of ['--build-x','--build-y','--build-opacity','--build-width','--build-height','--build-angle','--build-flip'])unit.el.style.removeProperty(key);
      if(unit.ribbon)unit.ribbon.style.removeProperty('--ink');
      for(const part of unit.parts){part.classList.remove('construction-detail');part.style.removeProperty('--part-progress');}
    }
  }

  pose(unit,dx,dy,opacity=1,angle=0,flip=0) {
    unit.dx=dx;unit.dy=dy;unit.angle=angle;unit.flip=flip;
    unit.el.style.setProperty('--build-flip',flip.toFixed(3)+'deg');
    unit.el.style.setProperty('--build-angle',angle.toFixed(3)+'deg');
    unit.el.style.setProperty('--build-x',dx.toFixed(2)+'px');unit.el.style.setProperty('--build-y',dy.toFixed(2)+'px');
    unit.el.style.setProperty('--build-opacity',String(opacity));
  }
  geometry(unit,x=1,y=1) {
    unit.el.style.setProperty('--build-width',String(x));unit.el.style.setProperty('--build-height',String(y));
    unit.el.dataset.drawProgress=String(Math.round(Math.min(x,y)*100));
  }
  details(unit,progress=1) {
    if(unit.ribbon){
      unit.ribbon.classList.toggle('is-drawing',progress<1);
      if(progress<1)unit.ribbon.style.setProperty('--ink',String(progress));
      else unit.ribbon.style.removeProperty('--ink');
    }
    const spread=unit.parts.length>10 ? .76 : unit.parts.length>2 ? .54 : .3;
    const step=spread/Math.max(1,unit.parts.length-1);
    unit.parts.forEach((part,i)=>{
      const t=Math.max(0,Math.min(1,(progress-i*step)/(1-spread)));
      part.style.setProperty('--part-progress',String(t*t*(3-2*t)));
    });
  }
  prepareText(unit) {
    if(!unit.type||unit.textRecords.length)return;
    const walker=document.createTreeWalker(unit.el,NodeFilter.SHOW_TEXT);
    const nodes=[];
    while(walker.nextNode()){
      const text=walker.currentNode;
      if(text.textContent.trim()&&!text.parentElement.closest('svg,script,style,input,textarea,.sr-only,.construction-run,[data-construction-static]'))nodes.push(text);
    }
    if(this.ink.unwritten)this.ink.prepare(unit,nodes);
    else for(const text of nodes){
      const run=document.createElement('span');run.className='construction-run';
      const readable=document.createElement('span');readable.className='sr-only';readable.textContent=text.textContent;run.append(readable);
      const characters=Array.from(text.textContent);
      for(const character of characters){const span=document.createElement('span');span.className='construction-letter';span.setAttribute('aria-hidden','true');span.textContent=character;run.append(span);unit.letters.push(span)}
      text.replaceWith(run);unit.textRecords.push({text,run});
    }
    unit.written=0;unit.el.dataset.written='0';unit.el.dataset.textLength=String(unit.letters.length);
  }
  typeText(unit,amount) {
    const next=Math.max(0,Math.min(unit.letters.length,amount));
    if(next===unit.written)return;
    if(unit.caret)this.ink.write(unit,next);
    else if(next>unit.written)for(let i=unit.written;i<next;i++)unit.letters[i].classList.add('is-written');
    else for(let i=next;i<unit.written;i++)unit.letters[i].classList.remove('is-written');
    unit.written=next;unit.el.dataset.written=String(next);
  }
  restoreText(unit) {
    if(unit.caret)this.ink.clear(unit);
    else for(const record of unit.textRecords)if(record.run.isConnected)record.run.replaceWith(record.text);
    unit.textRecords=[];unit.letters=[];unit.written=0;
    delete unit.el.dataset.written;delete unit.el.dataset.textLength;
  }
  reveal(unit,accessible=false) {
    for(const worker of this.team)if(worker.job?.unit===unit){worker.job=null;worker.node.hidden=true;worker.cursor.trail=[]}
    this.restoreText(unit);unit.eligible=false;unit.suspended=null;unit.owner=null;unit.stage='done';unit.state='done';unit.el.dataset.construction='done';
    this.geometry(unit);this.details(unit);this.pose(unit,0,0);
    if(accessible)this.onReveal(unit.el);
  }
  reset(delay=0) {
    this.delay=delay;this.measuredAt=-1;
    this.scrollY=window.scrollY;this.scrollVelocity=0;this.animationRate=1;this.scrollingUp=false;this.adjustmentsLeft=0;this.overlay.dataset.direction='down';
    for(const worker of this.team){worker.job=null;worker.node.hidden=true;worker.cursor.trail=[]}
    for(const unit of this.units){
      this.restoreText(unit);unit.owner=null;unit.stage=this.reduced?'done':'create';unit.state=this.reduced?'done':'waiting';unit.adjustedPass=-1;unit.suspended=null;
      unit.el.dataset.incident=unit.incident||'normal';unit.el.dataset.construction=unit.state;this.geometry(unit,this.reduced?1:0,this.reduced?1:0);this.details(unit,this.reduced?1:0);this.pose(unit,0,0,this.reduced?1:0);
    }
  }
  revealAll(){for(const unit of this.units)this.reveal(unit,true)}
  refreshLayout(){
    // Re-measure without finishing interrupted construction or revealing hidden text.
    this.measuredAt=-1;this.scrollY=window.scrollY;
    const width=window.innerWidth;
    const ratio=width/this.layoutWidth;
    this.layoutWidth=width;
    if(ratio>=1)return;
    // Réduire aussi les trajectoires interrompues hors champ. Elles peuvent
    // avoir commencé sur un écran large et reprendre sur un téléphone.
    for(const unit of this.units){
      if(unit.state==='waiting'||unit.state==='done'||unit.live)continue;
      if(width<=760&&unit.incident==='flip'){this.reveal(unit,true);continue;}
      const job=unit.owner?.job||unit.suspended;
      if(unit.scatter)unit.scatter.x*=ratio;
      if(job?.source)job.source.x*=ratio;
      unit.dx*=ratio;
      unit.el.style.setProperty('--build-x',unit.dx.toFixed(2)+'px');
    }
  }
  suspend(worker){
    if(!worker.job)return;
    const unit=worker.job.unit,job=worker.job;
    if(job.task==='adjust'){this.finish(worker);return}
    unit.suspended=job.resuming?{...job,phase:job.resumePhase,elapsed:job.resumeElapsed,resuming:false}:job;unit.owner=null;
    worker.job=null;worker.node.hidden=true;worker.cursor.trail=[];
  }
  ready(el){const unit=this.units.find(unit=>unit.el===el);return !unit||unit.state==='done'}
  owns(index){return !!this.team[index]?.job||!!this.team[index]?.helping}
  hideCursors(){for(const worker of this.team)worker.node.hidden=true}
  layoutRect(unit){
    // Recover the layout box from the rotated bounding box around its centre.
    const r=unit.el.getBoundingClientRect(),scale=Number(unit.el.style.getPropertyValue('--window-scale')||1);
    const width=unit.el.offsetWidth*scale,height=unit.el.offsetHeight*scale;
    const left=r.left+r.width/2-width/2-unit.dx,top=r.top+r.height/2-height/2-unit.dy;
    return {left,top,width,height,right:left+width,bottom:top+height};
  }
  measure({width,height}) {
    const nav=width<=720?54:64;
    for(const unit of this.units){
      if(unit.state==='done'&&(!this.adjustmentsLeft||unit.category!=='TITRE'))continue;
      const r=this.layoutRect(unit);unit.rect=r;
      unit.eligible=unit.state!=='done'&&!unit.owner&&r.width>0&&r.height>0&&r.bottom>nav&&r.top<height;
    }
  }
  choose(worker) {
    // Dispatch across the viewport from each cursor's actual position. Roles
    // break close ties; every free cursor can take every stage.
    let best=null,bestScore=Infinity;
    for(const unit of this.units){
      if(!unit.eligible||unit.owner||unit.state==='done')continue;
      const r=unit.rect;
      const distance=Math.hypot(worker.cursor.x-(r.left+r.width*.5),worker.cursor.y-(r.top+r.height*.5));
      const score=distance*.48-(unit.priority||0)*300-(unit.stage==='create'?0:90)-(unit.stage===worker.role?35:0)-(unit.suspended?100:0);
      if(score<bestScore){best=unit;bestScore=score}
    }
    return best;
  }
  chooseAdjustment(){
    if(!this.adjustmentsLeft||!this.scrollingUp||this.scrollVelocity<300)return null;
    return this.units.find(u=>u.stage==='done'&&!u.owner&&u.rect&&u.rect.top>85&&u.rect.bottom<window.innerHeight-25&&
      u.el.matches('h2,h3,.section-marker')&&u.adjustedPass!==this.upwardPass)||null;
  }
  assign(worker,unit,{width},task=unit.stage) {
    worker.helping=null;
    if(unit.suspended){
      const previous=unit.suspended;unit.suspended=null;
      worker.job={...previous,resuming:true,resumePhase:previous.phase,resumeElapsed:previous.elapsed,phase:'approach',elapsed:0,from:{x:worker.cursor.x,y:worker.cursor.y}};
      unit.owner=worker;worker.node.hidden=false;return;
    }
    if(task==='adjust'){unit.adjustedPass=this.upwardPass;this.adjustmentsLeft--;this.nextAdjustment=this.clock+8}
    if(task==='create'){
      this.prepareText(unit);
      const pose=scatteredPose(unit.index,width);
      if(width<=760&&unit.incident==='flip')delete unit.incident;
      pose.kind=unit.incident||'normal';pose.flip=0;pose.angle=pose.kind==='flip'?180:0;
      const spread=unit.live ? 0 : unit.opening ? .45 : .25+.42*Math.min(1,(this.scrollVelocity||0)/2400);
      pose.x*=spread;pose.y*=spread;
      unit.scatter=pose;unit.el.dataset.incident=pose.kind;
      this.pose(unit,pose.x,pose.y,0,pose.angle,pose.flip);this.geometry(unit,0,0);this.details(unit,0);
    }
    if(task==='place'&&unit.scatter){
      // A nearby panel occupies the working lane: the carried block veers around it.
      const near=this.units.find(other=>other!==unit&&other.state!=='waiting'&&other.rect&&unit.rect&&Math.abs(other.rect.top-unit.rect.top)<Math.max(other.rect.height,unit.rect.height)+32);
      unit.scatter.obstacle=near&&Math.random()<.32*Math.min(1,(this.scrollVelocity||0)/2400)?(unit.scatter.x>=0?1:-1):0;
    }
    const headline=unit.opening&&unit.category==='TITRE';
    const rate=unit.category==='TITRE'?48:185;
    const writingDuration=headline ? .76 : Math.min(.8,Math.max(.26,unit.letters.length/rate));
    const r=unit.rect||this.layoutRect(unit);
    const reach=Math.hypot(worker.cursor.x-r.left,worker.cursor.y-r.top);
    let createTime=.43*(unit.scatter?.duration||.8);
    if(unit.ribbon)createTime=1.12;
    else if(unit.category==='GAMES')createTime=.96;
    else if(unit.parts?.length>1)createTime=.62;
    else if(unit.type)createTime=.16;
    else if(unit.live)createTime=.34;
    const placeTime=unit.incident ? 1.5 : unit.opening||unit.parts?.length ? .62 : .38;
    const approachDuration=task==='create'&&unit.opening
      ? .09+Math.min(.10,reach/4300)+(5-unit.priority)*.068
      : .08+Math.min(.13,reach/3200);
    worker.job={unit,task,phase:'approach',elapsed:0,approachDuration,
      from:{x:worker.cursor.x,y:worker.cursor.y},
      source:{...unit.scatter,x:unit.dx,y:unit.dy,angle:unit.angle,flip:unit.flip||0},
      duration:task==='adjust'?1.05:task==='write'?writingDuration:task==='create'?createTime:placeTime};
    unit.owner=worker;worker.node.hidden=false;
    if(task!=='adjust'){unit.state='approach';unit.el.dataset.construction='approach';}
  }
  finish(worker) {
    const {unit,task}=worker.job;
    if(task==='create'){
      this.geometry(unit);this.details(unit);
      unit.stage=unit.live?'done':unit.letters.length?'write':'place';
      unit.state=unit.live?'done':'created';
    }else if(task==='write'){
      this.typeText(unit,unit.letters.length);this.restoreText(unit);this.details(unit);unit.stage='place';unit.state='written';
    }else{
      this.pose(unit,0,0);this.details(unit);unit.stage='done';unit.state='done';
    }
    unit.el.dataset.construction=unit.state;unit.owner=null;unit.eligible=unit.state!=='done';
    worker.job=null;worker.node.hidden=true;worker.cursor.trail=[];
  }
  caretRect(unit) {
    const index=Math.max(0,unit.written-1),letter=unit.letters[index];
    if(!letter)return null;
    const r=unit.caret?this.ink.position(unit,letter):letter.getBoundingClientRect();
    return {left:unit.written?r.right:r.left,top:r.top,height:Math.max(10,r.height)};
  }
  update(dt,{width,height,count,resizing=false,showOutlines,enabled}) {
    if(this.reduced||!enabled)return;
    const realDt=Math.max(0,Math.min(dt,.085));
    const delta=window.scrollY-this.scrollY;
    // Smooth real scroll velocity; advance the existing timeline, never skip its phases.
    const velocity=Math.min(6000,Math.abs(delta)/Math.max(realDt,1/120));
    this.scrollVelocity??=0;
    this.scrollVelocity+=(velocity-this.scrollVelocity)*(1-Math.exp(-realDt/(velocity>this.scrollVelocity ? .07 : .24)));
    this.animationRate=1+5*Math.min(1,this.scrollVelocity/2400);
    dt=realDt*this.animationRate;
    if(delta<-2){
      if(!this.scrollingUp){
        this.upwardPass++;
        if(this.clock>=(this.nextAdjustment||0))this.adjustmentsLeft=1;
      }
      this.scrollingUp=true;this.overlay.dataset.direction='up';
    }else if(delta>2){this.scrollingUp=false;this.overlay.dataset.direction='down'}
    this.scrollY=window.scrollY;
    this.clock+=dt;this.delay=Math.max(0,this.delay-dt);if(this.delay)return;
    // Un seul relevé de géométrie avant les écritures CSS de tous les curseurs.
    // Les déplacements de la souris ne nécessitent pas de remesurer tout le catalogue.
    if(this.measuredAt<0||delta||this.clock-this.measuredAt>.6){
      this.measure({width,height});this.measuredAt=this.clock;
    }
    const limit=Math.min(count,this.team.length);
    const ease=value=>{const t=Math.max(0,Math.min(1,value));return t*t*(3-2*t)};
    // Claim distinct blocks first. The resize pair is reserved only while it
    // really holds a window, and otherwise takes ordinary construction jobs.
    for(let i=0;i<this.team.length;i++){
      const worker=this.team[i];worker.helping=null;
      if(worker.job)worker.job.helper=null;
      if(i>=limit||(resizing&&i<2)){
        if(worker.job)this.suspend(worker);
        worker.node.hidden=true;continue;
      }
    }
    const available=this.team.slice(resizing?2:0,limit);
    for(let i=0;i<available.length;i++){
      const worker=available[(i+(resizing?0:2))%available.length];
      if(!worker.job){
        const unit=this.choose(worker);
        if(unit)this.assign(worker,unit,{width});
        else{
          const finished=this.chooseAdjustment();
          if(finished)this.assign(worker,finished,{width},'adjust');
          else worker.node.hidden=true;
        }
      }
    }
    const leads=available.filter(w=>w.job&&['create','place'].includes(w.job.task)&&w.job.phase!=='settle'&&w.job.unit.rect?.width>=110);
    for(const worker of available){
      if(worker.job||!leads.length)continue;
      const lead=leads.shift();worker.helping=lead.job;lead.job.helper=worker;
    }
    for(const worker of available){
      if(!worker.job)continue;
      const job=worker.job,unit=job.unit,r=unit.rect||this.layoutRect(unit);
      if(r.bottom<(width<=720?54:64)||r.top>height+50){this.suspend(worker);continue}
      const intensity=Math.min(1,this.scrollVelocity/2400);
      job.inertia??=intensity;
      job.inertia+=(intensity-job.inertia)*(1-Math.exp(-realDt/(intensity>job.inertia ? .07 : .65)));
      const precision=job.task==='place'||job.task==='adjust';
      const cap=job.phase==='settle'?1:precision?1.45:job.task==='write'?1.9:3;
      const assist=job.helper&&job.phase===job.task&&!precision?1.2:1;
      const speed=unit.opening?Math.max(.95,worker.cursor.speed??1):worker.cursor.speed??1;
      // Keep placement corrections legible and give every release its full settling time.
      const pace=job.phase==='settle'?1:precision&&job.phase!=='approach'?1+(speed-1)*.35:speed;
      job.elapsed+=realDt*Math.min(cap,this.animationRate*assist)*pace;
      if(job.phase==='approach'&&job.elapsed>=job.approachDuration){job.phase=job.resuming?job.resumePhase:job.task;job.elapsed=job.resuming?job.resumeElapsed:0;job.resuming=false;}
      else if(job.phase===job.task&&job.elapsed>=job.duration){
        job.phase='settle';job.elapsed=0;
        if(job.task==='create'){this.geometry(unit);this.details(unit);}
        if(job.task==='write')this.typeText(unit,unit.letters.length);
        if(job.task==='place'||job.task==='adjust')this.pose(unit,0,0);
      }else if(job.phase==='settle'&&job.elapsed>=(job.task==='adjust' ? .24 : precision ? .14 : .06)){this.finish(worker);continue;}
      let drawX=1,drawY=1;
      if(job.task==='create'){
        const p=job.phase==='approach'?(job.resuming?(job.resumePhase==='settle'?1:ease(job.resumeElapsed/job.duration)):0):job.phase==='settle'?1:ease(job.elapsed/job.duration);
        const sideways=job.source.draw>.5;
        drawX=sideways?Math.min(1,p*1.8):Math.pow(p,.8);
        drawY=sideways?Math.pow(p,1.5):Math.min(1,p*1.5);
        // Construire le cadre avant le dessin ou les pièces de la cartouche.
        if(unit.ribbon||unit.parts?.length>2){
          drawX=Math.min(1,p*2.35);
          drawY=Math.min(1,p*2.85);
        }
        if(unit.label){drawX=p;drawY=1;}
        if(unit.ribbon)unit.pen=unit.guide(p);
        this.geometry(unit,unit.ribbon?1:drawX,unit.ribbon?1:drawY);
        this.details(unit,p);
        this.pose(unit,job.source.x,job.source.y,p>0?1:0,job.source.angle,job.source.flip);
      }
      if(job.task==='write'&&job.phase==='write'){
        // Discrete characters with short pauses give the caret an actual writing rhythm.
        const p=Math.min(1,job.elapsed/job.duration),paced=Math.max(0,Math.min(1,p-.022*Math.sin(p*Math.PI*6)));
        this.typeText(unit,Math.floor(unit.letters.length*paced));
      }
      if(job.task==='place'&&job.phase==='place'){
        const pose=placementPose(job.source,job.elapsed/job.duration,job.inertia);
        this.pose(unit,pose.x,pose.y,1,pose.angle,pose.flip);
      }
      if(job.task==='adjust'&&job.phase==='adjust'){
        const p=Math.min(1,job.elapsed/job.duration),nudge=Math.sin(p*Math.PI);
        this.pose(unit,(unit.index%2?1:-1)*nudge*1.8,nudge*.6,1,(unit.index%2?1:-1)*nudge*.45);
      }
      const box=r;
      const angle=unit.angle*Math.PI/180,cx=box.left+unit.dx+box.width/2,cy=box.top+unit.dy+box.height/2;
      const onBlock=(x,y)=>{
        const localX=x-box.width/2,localY=y-box.height/2,yaw=(unit.flip||0)*Math.PI/180;
        const perspective=1000/(1000+localX*Math.sin(yaw)),px=localX*Math.cos(yaw)*perspective,py=localY*perspective;
        return {x:cx+px*Math.cos(angle)-py*Math.sin(angle),y:cy+px*Math.sin(angle)+py*Math.cos(angle)};
      };
      let point=onBlock(14,10);
      if(job.task==='create')point=unit.pen?onBlock(box.width*unit.pen.x,box.height*unit.pen.y):onBlock(box.width*drawX,box.height*drawY);
      if(job.task==='place')point=onBlock(box.width,0);
      const caret=job.task==='write'?this.caretRect(unit):null;
      if(caret)point={x:caret.left+6,y:caret.top+caret.height*.72};
      if(job.helper&&job.phase!=='settle'){
        // Trace the opposite corner or carry the opposite end of the panel.
        const helper=job.helper;
        const target=job.task==='create'?onBlock(0,box.height*drawY):onBlock(0,box.height);
        const follow=1-Math.exp(-18*dt*(helper.cursor.speed ?? 1));
        helper.cursor.x+=(target.x-helper.cursor.x)*follow;
        helper.cursor.y+=(target.y-helper.cursor.y)*follow;
        helper.node.hidden=false;helper.frame.hidden=true;helper.caret.hidden=true;
        helper.node.dataset.phase=job.phase;helper.node.dataset.task='assist';
        helper.pointer.style.transform=`translate3d(${helper.cursor.x}px,${helper.cursor.y}px,0)`;
      }
      const c=worker.cursor;
      if(job.phase==='approach'){
        const p=ease(job.elapsed/job.approachDuration);c.x=job.from.x+(point.x-job.from.x)*p;c.y=job.from.y+(point.y-job.from.y)*p;
      }else{c.x=point.x;c.y=point.y}
      worker.pointer.style.transform=`translate3d(${c.x}px,${c.y}px,0)`;
      const f=worker.frame;f.style.left=box.left+unit.dx+'px';f.style.top=box.top+unit.dy+'px';f.style.width=box.width*drawX+'px';f.style.height=box.height*drawY+'px';f.style.transformOrigin=(box.width/2)+'px '+(box.height/2)+'px';f.style.rotate=unit.angle+'deg';f.style.transform='perspective(1000px) rotateY('+(unit.flip||0)+'deg)';f.hidden=job.phase==='approach';
      worker.caret.hidden=!(caret&&job.phase==='write');
      if(caret){worker.caret.style.left=caret.left+'px';worker.caret.style.top=caret.top+'px';worker.caret.style.height=caret.height+'px'}
      const verb=job.task==='place'&&unit.incident==='drop'?'RATTRAPER':job.task==='place'&&unit.incident==='flip'?'RETOURNER':job.task==='place'&&job.source.obstacle?'DÉGAGER':job.task==='adjust'?'AJUSTER':job.task==='create'?'CRÉER':job.task==='write'?'ÉCRIRE':Math.abs(unit.angle)>1?'REDRESSER':'ALIGNER';
      worker.caption.textContent=verb+' / '+unit.category+(job.task==='write'?' · '+unit.written+'/'+unit.letters.length:job.task==='place'?' · '+Math.abs(unit.angle).toFixed(1)+'°':'');
      worker.node.dataset.phase=job.phase;worker.node.dataset.task=job.task;
      worker.node.classList.toggle('hide-selection',!showOutlines);
      worker.node.classList.toggle('compact-label',!unit.opening&&(box.height<90||job.task==='write'));
      if(job.task!=='adjust'){unit.state=job.phase;unit.el.dataset.construction=job.phase;}
    }
  }
}
