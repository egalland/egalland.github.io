// Visionneuse dédiée au portfolio. Géométrie et articulations viennent du dépôt public MUE.
const models = [
  ['socle','Socle','Tête sur socle'],
  ['compact','Compact','Deux roues et pince'],
  ['poly','4 × 4','Mât télescopique'],
  ['hex','6 pattes','Hexapode'],
  ['oct','8 pattes','Araignée']
];
const still=(kind,open)=>new URL(`./mue/${kind}${open?'-structure.webp':'.jpg'}`,import.meta.url).href;
const turn=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 11-4 4 4 4M2 15h13a6 6 0 0 0 0-12h-2"/></svg>`;
const layers=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg>`;
export async function setup(stage,{signal,motion,state}) {
  state.kind??='compact';
  state.open??=false;
  stage.innerHTML=`<div class="mu-inner">
    <img class="mu-preview" alt="" src="${still(state.kind,state.open)}">
    <canvas class="mu-canvas" hidden tabindex="0" role="img" aria-label="Maquette 3D de MUE. Tourne-la avec les flèches du clavier."></canvas>
    <div class="mu-title" role="status"></div>
    <button class="st-btn mu-assembly" data-mode="explode">${layers}<span></span></button>
    <div class="mu-spin" hidden>
      <button class="st-mini" aria-label="Tourner à gauche" data-turn="-1">${turn}</button>
      <button class="st-mini" aria-label="Tourner à droite" data-turn="1">${turn}</button>
    </div>
    <div class="mu-series" role="group" aria-label="Châssis de MUE">
      ${models.map(([id,label])=>`<button data-kind="${id}">${label}</button>`).join('')}
    </div>
  </div>`;
  const canvas=stage.querySelector('canvas'),poster=stage.querySelector('img');
  const explode=stage.querySelector('.mu-assembly'),spin=stage.querySelector('.mu-spin');
  const title=stage.querySelector('.mu-title');
  const hint=stage.closest('.st-board').querySelector('.st-hint');
  const choices=[...stage.querySelectorAll('[data-kind]')];
  let engine;
  function refresh() {
    const [,label,detail]=models.find(([id])=>id===state.kind);
    choices.forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.kind===state.kind)));
    title.innerHTML=`<b>${label}</b><span>${detail}</span>`;
    explode.setAttribute('aria-pressed',String(state.open));
    explode.querySelector('span').textContent=engine?(state.open?'Assembler':'Vue éclatée'):(state.open?'Modèle':'Structure');
    if(engine)engine.update();
    else {
      poster.src=still(state.kind,state.open);
      poster.alt='MUE · '+detail+(state.open?' · structure':'');
    }
  }
  function fallback() {
    engine?.destroy();
    engine=null;
    canvas.hidden=spin.hidden=true;
    poster.hidden=false;
    stage.dataset.mode='images';
    hint.textContent='Choisis une base et examine sa structure. Les rendus fixes prennent le relais quand la 3D est indisponible.';
    refresh();
  }
  choices.forEach(btn=>btn.onclick=()=>{state.kind=btn.dataset.kind;refresh()});
  explode.onclick=()=>{state.open=!state.open;refresh()};
  refresh();
  let stopped=false;
  async function start() {
    if(signal.aborted||stopped)return;
    try {
      if(!window.WebGLRenderingContext||!canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'}))return fallback();
      const {Mecanique}=await import('./mue/mecanique.mjs');
      if(signal.aborted||stopped)return;
      canvas.hidden=false;
      engine=viewer(canvas,Mecanique,state,motion,signal);
      refresh();
      poster.hidden=true;
      spin.hidden=false;
      stage.dataset.mode='3d';
      canvas.addEventListener('webglcontextlost',fallback,{once:true,signal});
      for (const btn of spin.children)btn.onclick=()=>engine?.turn(Number(btn.dataset.turn));
    } catch (error) {
      console.warn('Vue de secours MUE',error.message);
      fallback();
    }
  }
  const task=requestAnimationFrame(()=>requestAnimationFrame(start));
  return ()=>{stopped=true;cancelAnimationFrame(task);engine?.destroy()};
}

function viewer(canvas,M,state,motion,signal) {
  const T=globalThis.THREE;
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setClearColor(0,0);
  renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1));
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,9000);
  camera.up.set(0,0,1);
  const hemisphere=new T.HemisphereLight(0xfffcf4,0xc0d8e0,2.4);
  hemisphere.position.set(0,0,1000);
  const sun=new T.DirectionalLight(0xffffef,2.6);
  sun.position.set(620,-430,1320);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  Object.assign(sun.shadow.camera,{near:20,far:3000,left:-650,right:650,top:650,bottom:-650});
  sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.55;sun.shadow.bias=-.0003;
  const key=new T.DirectionalLight(0xbdeaff,2.3);key.position.set(-600,350,770);
  const fill=new T.DirectionalLight(0xffdcb9,1.3);fill.position.set(700,300,220);
  scene.add(hemisphere,sun,key,fill);
  const ground=new T.Mesh(new T.PlaneGeometry(3900,3900),new T.ShadowMaterial({opacity:.16,color:0x102f30}));
  ground.receiveShadow=true;ground.position.z=-1;
  scene.add(ground);
  // Reflets des bandes lumineuses, synthétisés sur place.
  const env=document.createElement('canvas');
  env.width=512;env.height=256;
  const ctx=env.getContext('2d');
  const g=ctx.createLinearGradient(0,0,0,256);
  ['#f7ffff','#7696a2','#252832','#35454b','#d5d5ca'].forEach((c,i)=>g.addColorStop(i/4,c));
  ctx.fillStyle=g;ctx.fillRect(0,0,512,256);ctx.fillStyle='#fffbea';
  [12,78,214,287,388,460].forEach(x=>ctx.fillRect(x,27,25,100));
  const map=new T.CanvasTexture(env);
  map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.SRGBColorSpace;
  scene.environment=map;

  let rig,drag,frame=0,last=0,dead=false;
  let azimuth=-.85,pitch=.38,extent=Number(state.open);
  let desired=azimuth,target=extent,swish=0;
  let focus=new T.Vector3(),width=0,height=0;
  const limit=a=>Math.min(1.37,Math.max(.06,a));
  function paint(time) {
    frame=0;
    if(dead||!rig||!canvas.clientWidth)return;
    const dt=Math.max(.016,Math.min(.06,(time-last)/1000));
    last=time;
    const amount=motion.paused?1:1-Math.exp(-dt*11);
    extent+=(target-extent)*amount;
    azimuth+=(desired-azimuth)*amount;
    swish=motion.paused?0:Math.max(0,swish-dt*1.72);
    const kind=rig.kind;
    const lift=rig.big?80:rig.compact?20:0;
    const pan=Math.sin(azimuth)*36;
    rig.set({pan,tilt:9+Math.sin(swish*Math.PI*2)*9,blink:Math.max(0,1-Math.abs(swish-.57)*12),fan:.98,gap:56,reach:0,lift,tint:'#12dfcb',explode:extent});
    ground.position.z=-1-extent*54;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(width!==w||height!==h){width=w;height=h;renderer.setSize(w,h,false)}
    // Cadrage stable pendant la rotation, espace supplémentaire pour la vue éclatée.
    const [z,size,wide,extra,up]={
      poly:[332,856,747,318,120],socle:[139,336,317,187,78],
      compact:[153,414,483,172,78],hex:[150,458,547,166,78],oct:[150,458,556,166,78]
    }[kind];
    const half=Math.max(size+extent*extra,(wide+extent*165)*h/w)/2;
    const side=half*w/h;
    Object.assign(camera,{top:half,bottom:-half,left:-side,right:side});
    camera.updateProjectionMatrix();
    focus.set(rig.big?53:rig.compact?49:0,0,z+extent*up);
    camera.position.set(Math.cos(azimuth)*Math.cos(pitch),Math.sin(azimuth)*Math.cos(pitch),Math.sin(pitch)).multiplyScalar(2600).add(focus);
    camera.lookAt(focus);
    renderer.render(scene,camera);
    if(Math.abs(target-extent)>.001||Math.abs(desired-azimuth)>.001||swish>0)schedule();
  }
  function schedule(){if(!dead&&!frame)frame=requestAnimationFrame(paint)}
  function update(){
    if(state.kind!==rig?.kind){
      M.free(rig?.root);
      rig=M.chassis(state.kind,{direction:true,lidar:true,rear:true,induction:true});
      scene.add(rig.root);
      azimuth=desired=rig.big?-.93:rig.stand?-.74:-.84;
      pitch=rig.big?.31:rig.stand?.19:.39;
      swish=1;
    }
    target=Number(state.open);
    schedule();
  }
  function turn(dir){desired+=dir*Math.PI/4;schedule()}
  const resize=new ResizeObserver(schedule);
  resize.observe(canvas);
  const unlisten=motion.subscribe(schedule);
  canvas.addEventListener('pointerdown',event=>{
    if(event.button!==0||!event.isPrimary)return;
    canvas.setPointerCapture(event.pointerId);
    drag={x:event.clientX,y:event.clientY,a:azimuth,p:pitch};
  },{signal});
  canvas.addEventListener('pointermove',event=>{
    if(!drag||!canvas.hasPointerCapture(event.pointerId))return;
    azimuth=desired=drag.a-(event.clientX-drag.x)*.012;
    pitch=limit(drag.p+(event.clientY-drag.y)*.009);
    schedule();
  },{signal});
  canvas.addEventListener('lostpointercapture',()=>{drag=null},{signal});
  canvas.addEventListener('keydown',e=>{
    if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='ArrowRight'||e.key==='ArrowLeft')turn(e.key==='ArrowRight'?1:-1);
    else {pitch=limit(pitch+(e.key==='ArrowUp'?.15:-.15));schedule()}
  },{signal});
  function destroy(){
    if(dead)return;
    dead=true;
    cancelAnimationFrame(frame);resize.disconnect();unlisten?.();
    M.free(rig?.root);sun.shadow.dispose();ground.geometry.dispose();ground.material.dispose();
    map.dispose();renderer.dispose();renderer.forceContextLoss();
  }
  return {update,turn,destroy};
}
