// Échantillon visuel autonome. Ni les poids ni les bobines ne sont des relevés.
const colors=[
  ['Mandarine',285,[253,124,48]],
  ['Lagon',470,[49,210,191]],
  ['Iris',156,[174,135,255]]
];
const grams=42;
const layerCount=144;

function lathe(canvas) {
  const ctx=canvas.getContext('2d');
  const buffer=document.createElement('canvas'),ink=buffer.getContext('2d');
  const segments=112;
  let previous,level=0,color,zoom,x,y;
  const ring=(layer,inset=0)=>{
    const t=layer/layerCount;
    const body=94-26*t+53*Math.sin(Math.PI*t*1.52)+54*t**7;
    const points=[];
    for(let i=0;i<segments;i++){
      const a=i/segments*2*Math.PI;
      const r=body*(.942+.058*Math.cos(a*14-t*20)) - inset;
      points.push([r*Math.cos(a),r*Math.sin(a)*.265-318*t]);
    }
    return points;
  };
  function path(context,points){
    context.beginPath();
    for(const pt of points)context.lineTo(...pt);
    context.closePath();
  }
  const shade=k=>'rgb('+color.map(n=>Math.max(0,Math.min(255,Math.round(n*k+(k>1?(k-1)*110:0))))).join(',')+')';
  function layer(step){
    const row=ring(step);
    for(let i=0;i<segments;i++){
      const j=(i+1)%segments;
      const a=row[i],b=row[j];
      const dx=a[0]-b[0],dy=(b[1]-a[1])/.265;
      if(dx<0)continue;
      const normal=Math.hypot(dx,dy);
      const bright=(dx*.69-dy*.54)/normal;
      const light=.48+Math.max(-.25,bright)*.7+Math.pow(Math.max(0,bright),11)*.4;
      path(ink,[a,b,previous[j],previous[i]]);
      ink.fillStyle=ink.strokeStyle=shade(light);
      ink.lineWidth=.85;ink.stroke();ink.fill();
      ink.beginPath();ink.moveTo(...a);ink.lineTo(...b);
      ink.strokeStyle='rgba(55,20,2,.22)';ink.lineWidth=.49;ink.stroke();
    }
    previous=row;
  }
  function show(step,spool) {
    const w=canvas.width,h=canvas.height;
    if(!w||!h)return;
    const tone=colors[spool][2];
    if(!previous||step<level||color!==tone||buffer.width!==w||buffer.height!==h){
      buffer.width=w;buffer.height=h;
      zoom=Math.min(w/375,h/460);
      x=w*.5;y=h*.5+157*zoom;
      ink.setTransform(zoom,0,0,zoom,x,y);
      color=tone;
      level=0;previous=ring(0);
    }
    while(level<step)layer(++level);
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,w,h);
    ctx.drawImage(buffer,0,0);
    ctx.setTransform(zoom,0,0,zoom,x,y);
    path(ctx,previous);
    ctx.fillStyle=shade(1.33);ctx.fill();
    const hole=ring(step,6);
    path(ctx,hole);
    const top=hole[0][1],r=hole[0][0]*.27;
    const g=ctx.createLinearGradient(0,top-r,0,top+r);
    g.addColorStop(0,shade(.52));g.addColorStop(.9,shade(.13));
    ctx.fillStyle=g;ctx.fill();
    if(step<layerCount){
      ctx.strokeStyle='#ffebae';ctx.beginPath();
      ctx.moveTo(-162,top);ctx.lineTo(162,top);ctx.stroke();
      ctx.fillStyle='#ffecb3';ctx.beginPath();ctx.arc(hole[step%segments][0],top,4,0,Math.PI*2);ctx.fill();
    }
  }
  return show;
}

export function setup(stage,{motion,state}){
  state.color??=0;
  state.weights??=colors.map(c=>c[1]);
  stage.innerHTML=`<div class="sp-grid"></div><div class="sp-model">
    <canvas role="img" aria-label="Vase à côtes torsadées, simulé couche par couche"></canvas></div>
    <div class="sp-panel">
      <small>STI3D · Démo</small><b>Vase torsadé</b>
      <div class="sp-config">
        <span class="sp-name"></span>
        <div class="sp-swatches" role="group" aria-label="Couleur du filament">
        ${colors.map(([name,,rgb],i)=>`<button aria-label="Bobine ${name}" title="${name}" style="--filament:rgb(${rgb})" data-spool="${i}"><i></i></button>`).join('')}</div>
        <div class="sp-value"><strong></strong><span> g restants</span></div>
        <div class="sp-gauge"><i></i></div>
      </div>
      <div class="sp-simulate">
        <button class="sp-print">Simuler · 42 g</button>
        <button class="sp-reset" aria-label="Rétablir les stocks de démonstration" title="Rétablir les stocks">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5v6h6M4 11a8.6 8.6 0 1 1 2.4 7"/></svg>
        </button>
      </div>
    </div>
    <span class="sp-layer" role="status">${layerCount} couches</span>`;
  const one=selector=>stage.querySelector(selector);
  const canvas=one('canvas');
  const show=lathe(canvas),print=one('.sp-print'),reset=one('.sp-reset');
  const swatches=[...stage.querySelectorAll('[data-spool]')];
  let step=layerCount,frame=0,running=false;
  function refresh(){
    const [name,,rgb]=colors[state.color];
    const left=state.weights[state.color];
    stage.style.setProperty('--tone','rgb('+rgb+')');
    one('.sp-name').textContent='PLA '+name;
    one('.sp-value strong').textContent=left;
    one('.sp-gauge i').style.width=(left/500*100)+'%';
    swatches.forEach((b,i)=>{
      b.setAttribute('aria-pressed',String(i===state.color));
      b.disabled=running;
    });
    print.textContent=left<grams?'Stock insuffisant':'Simuler · '+grams+' g';
    print.disabled=left<grams||running;
    show(step,state.color);
  }
  const ro=new ResizeObserver(()=>{
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=canvas.clientWidth*dpr;
    canvas.height=canvas.clientHeight*dpr;
    show(step,state.color);
  });
  ro.observe(canvas);
  swatches.forEach((btn,i)=>btn.onclick=()=>{
    state.color=i;one('.sp-layer').textContent=layerCount+' couches';refresh();
  });
  print.onclick=()=>{
    if(running||state.weights[state.color]<grams)return;
    running=true;step=0;refresh();
    const start=performance.now();
    one('.sp-layer').textContent='En cours…';
    function advance(now) {
      step=motion.paused?layerCount:Math.min(layerCount,Math.round(layerCount*(now-start)/2400));
      show(step,state.color);
      if(step===layerCount){
        running=false;
        state.weights[state.color]-=grams;
        one('.sp-layer').textContent='−'+grams+' g · OK';
        refresh();
      }else{
        print.textContent=Math.floor(100*step/layerCount)+' %';
        frame=requestAnimationFrame(advance);
      }
    }
    frame=requestAnimationFrame(advance);
  };
  reset.onclick=()=>{
    cancelAnimationFrame(frame);step=layerCount;running=false;
    state.weights=colors.map(c=>c[1]);
    one('.sp-layer').textContent='Stock rétabli';refresh();
  };
  refresh();
  return ()=>{ro.disconnect();cancelAnimationFrame(frame)};
}
