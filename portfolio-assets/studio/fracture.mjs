// Une découpe de Voronoï par intersections de demi-plans. Les morceaux
// conservent leurs pixels d’origine et se rejoignent exactement à zéro.
export function pieces(seed) {
  function random() {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  const centers=Array.from({length:30},(_,i)=>[
    (i%6+.1+.8*random())*160,(Math.floor(i/6)+.1+.8*random())*144
  ]);
  return centers.map(([x,y])=>{
    let poly=[[0,0],[960,0],[960,720],[0,720]];
    for (const [a,b] of centers) {
      if(x===a&&y===b)continue;
      const d=([u,v])=>(u-(x+a)/2)*(a-x)+(v-(y+b)/2)*(b-y);
      const next=[];
      poly.forEach((p,i)=>{
        const q=poly[(i+1)%poly.length];
        const e=d(p),f=d(q);
        if(e<=0)next.push(p);
        if((e>0)!==(f>0))next.push(p.map((c,j)=>c+e/(e-f)*(q[j]-c)));
      });
      poly=next;
    }
    const distance=Math.hypot(x-480,y-360);
    return {x,y,poly,angle:(random()-.5)*.8,depth:.17+.74*random(),
      dx:(x-480)/distance*(40+random()*54)+(x-480)*.18,
      dy:(y-360)/distance*(40+random()*44)+(y-360)*.23};
  }).sort((a,b)=>a.depth-b.depth);
}

export async function setup(stage,{signal,motion,state}){
  state.seed??=202625;
  state.ratio??=38;
  stage.innerHTML=`<div class="fr-paper"></div>
    <canvas class="fr-image" role="img" aria-label="Bouquet de fleurs en laine, découpé en trente éclats"></canvas>
    <div class="fr-tools">
      <label><span>Écart <output></output></span><input aria-label="Écart entre les éclats" type="range" min="0" max="100" step="1" value="${state.ratio}"></label>
      <button class="fr-mix st-mini" aria-label="Nouvelle découpe" title="Nouvelle découpe"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 4-2.5m6-7.5c1-1 2-2 4-2h2m-3-3 3 3-3 3"/></svg></button>
      <button class="fr-fit st-btn"></button>
    </div>`;
  const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d');
  const range=stage.querySelector('input'),out=stage.querySelector('output');
  const fit=stage.querySelector('.fr-fit');
  const img=new Image();
  img.src=new URL('./fracture/bouquet.webp',import.meta.url);
  await img.decode();
  if(signal.aborted)return;
  let cells=pieces(state.seed),offset=state.ratio,tick=0;
  function paint() {
    const w=canvas.width,h=canvas.height;
    if(!w||!h)return;
    const spread=offset/100;
    const scale=Math.min(w/(1040+340*spread),h/(770+296*spread));
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,w,h);
    ctx.translate(w/2,h/2);
    ctx.scale(scale,scale);
    ctx.translate(-480,-360);
    function shadow(depth) {
      ctx.shadowColor='rgba(87,43,21,.36)';
      ctx.shadowOffsetX=scale*(2+depth*7);
      ctx.shadowOffsetY=scale*(5+depth*16);
      ctx.shadowBlur=scale*(10+depth*17);
    }
    if(offset<.5) {
      ctx.save();shadow(0);
      ctx.drawImage(img,0,0,960,720);ctx.restore();return;
    }
    for(const {poly,x,y,depth,dx,dy,angle} of cells) {
      ctx.save();
      ctx.translate(x+spread*dx,y+spread*dy);
      ctx.rotate(angle*spread);
      ctx.scale(1-.12*spread,1-.12*spread);
      ctx.translate(-x,-y);
      ctx.beginPath();
      for(const [a,b] of poly)ctx.lineTo(a,b);
      ctx.closePath();
      ctx.save();
      shadow(depth*spread);
      ctx.fillStyle='#aa754e';ctx.fill();
      ctx.restore();
      ctx.strokeStyle='#b28361';
      ctx.lineWidth=1+3*spread;ctx.stroke();
      ctx.clip();ctx.drawImage(img,0,0,960,720);
      ctx.strokeStyle='rgba(255,244,198,.6)';ctx.lineWidth=4;ctx.stroke();
      ctx.restore();
    }
  }
  const resize=new ResizeObserver(()=>{
    const dpr=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(canvas.clientWidth*dpr);canvas.height=Math.round(canvas.clientHeight*dpr);
    paint();
  });
  resize.observe(canvas);
  function update() {
    range.value=state.ratio;out.value=state.ratio+' %';
    range.setAttribute('aria-valuetext',state.ratio+' %');
    range.style.setProperty('--pos',state.ratio+'%');
    fit.textContent=state.ratio?'Réunir':'Éclater';
  }
  function change(value,animate=true) {
    cancelAnimationFrame(tick);
    state.ratio=value;update();
    const start=performance.now(),from=offset;
    function frame(t){
      const f=motion.paused||!animate?1:Math.max(0,Math.min(1,(t-start)/420));
      offset=from+(value-from)*(1-(1-f)**3);
      paint();
      if(f<1)tick=requestAnimationFrame(frame);
    }
    tick=requestAnimationFrame(frame);
  }
  update();
  range.oninput=()=>change(Number(range.value),false);
  fit.onclick=()=>change(state.ratio?0:55);
  stage.querySelector('.fr-mix').onclick=()=>{
    cells=pieces(++state.seed);
    const previous=state.ratio;
    offset=0;
    change(previous||48);
  };
  return ()=>{resize.disconnect();cancelAnimationFrame(tick)};
}
