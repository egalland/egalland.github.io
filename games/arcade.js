import {motion} from '../portfolio-assets/motion.mjs?v=nav2';

const share = document.querySelector('#sharePage');
const message = document.querySelector('#message');
let hide;
function announce(text) {
  clearTimeout(hide);
  message.textContent=text;
  hide=setTimeout(()=>{message.textContent=''},2600);
}
share.hidden=false;
share.addEventListener('click',async ()=>{
  const url=new URL('./',location.href).href;
  if(navigator.share && matchMedia('(pointer:coarse)').matches) {
    try{ await navigator.share({title:document.title,url});return }
    catch(error){ if(error.name==='AbortError')return }
  }
  try{
    await navigator.clipboard.writeText(url);
    announce('Lien copié !');
  }catch{window.prompt('Copie le lien de la salle de jeux',url)}
});

const grid=document.querySelector('.games');
const covers=[...grid.querySelectorAll('.cover')];
const picker=document.querySelector('.mode-picker');
const filters=[...picker.querySelectorAll('button')];
const results=document.querySelector('#results');
const feature=document.querySelector('.feature');
const backdrop=feature.querySelector('.backdrop');
const copy=feature.querySelector('.feature-copy');
const title=feature.querySelector('h2');
const meta=feature.querySelector('.feature-meta');
const summary=feature.querySelector('.feature-summary');
const launch=feature.querySelector('.launch');
const browse=document.querySelector('.browse');
const counter=browse.querySelector('.counter');
const deck=document.querySelector('.deck');
const canHover=matchMedia('(any-hover:hover) and (any-pointer:fine)');
let visible=covers, active=null, pointed=null, frame=0, x=0, y=0;
let hoverTimer, hoverOrigin, hoverX=0, hoverY=0;


function updateCounter(){
  counter.textContent=String(visible.indexOf(active)+1).padStart(2,'0')+' / '+String(visible.length).padStart(2,'0');
}

// L’image et les textes viennent du boîtier lui-même. Une seule affiche est active.
function preview(card,announceChange=false){
  if(!card||card.hidden)return;
  if(card===active){updateCounter();return}
  active?.removeAttribute('aria-current');
  active=card;
  hoverOrigin=null;
  card.setAttribute('aria-current','true');
  feature.className='feature '+card.dataset.color;
  title.textContent=card.querySelector('h2').textContent;
  title.dataset.long=title.textContent.length>16?'yes':'no';
  meta.replaceChildren(card.querySelector('.type').cloneNode(true));
  summary.textContent=card.querySelector('.caption p').textContent;
  const action=card.querySelector('.cta');
  launch.href=card.href;
  launch.replaceChildren(...[...action.childNodes].map(n=>n.cloneNode(true)));
  launch.setAttribute('aria-label',action.textContent+' · '+title.textContent);
  const scene=card.querySelector('.art').cloneNode(true);
  scene.className='billboard';
  scene.dataset.game=card.id;
  scene.querySelectorAll('.poster,.logo').forEach(item=>item.remove());
  for(const image of scene.querySelectorAll('img'))image.loading='eager';
  const last=backdrop.lastElementChild;
  // La galerie reste légère, y compris pendant un balayage rapide à la souris.
  backdrop.replaceChildren(...(last&&!motion.paused?[last,scene]:[scene]));
  for(const a of copy.getAnimations())a.cancel();
  if(!motion.paused){
    copy.animate([{opacity:.55,transform:'translateX(-6px)'},{opacity:1,transform:'none'}],
      {duration:255,easing:'cubic-bezier(.15,.6,.23,1)'});
    const incoming=scene.animate([{opacity:0,transform:'scale(1.05)'},{opacity:1,transform:'none'}],
      {duration:last?340:500,easing:'cubic-bezier(.2,.72,.21,1)'});
    incoming.finished.then(()=>{if(scene===backdrop.lastElementChild)last?.remove()}).catch(()=>{});
    for(const [i,image] of scene.querySelectorAll('img:not(.scene)').entries()){
      image.animate([{transform:'translateY('+(10+i*5)+'px) scale(.96)'},{transform:'none'}],
        {duration:400+i*45,easing:'cubic-bezier(.15,.68,.26,1)'});
    }
  }
  updateCounter();
  if(announceChange)results.textContent=title.textContent+' · '+summary.textContent;
}
function reveal(card){
  const box=card.getBoundingClientRect();
  const top=deck.getBoundingClientRect().bottom+14;
  const side=getComputedStyle(document.body).getPropertyValue('--side').trim()==='1';
  const clearance=side?14:top;
  const distance=box.top<clearance ? box.top-clearance : Math.max(0,box.bottom-innerHeight+18);
  if(distance)window.scrollBy({top:distance,behavior:'instant'});
}
function clearHover(){
  clearTimeout(hoverTimer);
  hoverTimer=undefined;
}
// Entre la cartouche et le bouton, laisser le temps de traverser les autres rangées.
function headingToLaunch(x,y){
  if(!hoverOrigin||y>=hoverOrigin.y-4)return false;
  const target=launch.getBoundingClientRect();
  const fraction=(y-hoverOrigin.y)/(target.top+target.height/2-hoverOrigin.y);
  if(fraction<=0||fraction>1)return false;
  const center=hoverOrigin.x+fraction*(target.left+target.width/2-hoverOrigin.x);
  return Math.abs(x-center)<=24+fraction*(target.width/2+24);
}
function schedulePreview(card,event){
  if(card===active){
    hoverOrigin={x:event.clientX,y:event.clientY};
    return;
  }
  if(hoverTimer!==undefined && Math.hypot(event.clientX-hoverX,event.clientY-hoverY)<5)return;
  clearHover();
  hoverX=event.clientX;
  hoverY=event.clientY;
  hoverTimer=setTimeout(()=>{
    hoverTimer=undefined;
    if(pointed!==card)return;
    preview(card);
    hoverOrigin={x:hoverX,y:hoverY};
  },headingToLaunch(hoverX,hoverY)?420:70);
}
function reset(){
  clearHover();
  cancelAnimationFrame(frame);
  frame=0;
  if(pointed){
    for(const key of ['--x','--y'])pointed.style.removeProperty(key);
    pointed.removeAttribute('data-pointed');
    pointed=null;
  }
}
function filterGames(mode){
  reset();
  hoverOrigin=null;
  for(const button of filters) button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  for(const cover of covers)cover.hidden=mode!=='all' && !cover.dataset.modes.split(' ').includes(mode);
  visible=covers.filter(item=>!item.hidden);
  preview(visible.includes(active)?active:visible[0]);
  results.textContent=visible.length+' jeux affichés';
  reveal(active);
}
for(const button of filters)button.addEventListener('click',()=>filterGames(button.dataset.mode));
function shiftGame(n){
  clearHover();
  const next=visible[(visible.indexOf(active)+n+visible.length)%visible.length];
  preview(next,true);
  reveal(next);
}
browse.querySelector('.next').addEventListener('click',()=>shiftGame(1));
browse.querySelector('.previous').addEventListener('click',()=>shiftGame(-1));

document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey||event.defaultPrevented)return;
  if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key))return;
  clearHover();
  const current=visible.indexOf(document.activeElement);
  const tab=filters.indexOf(document.activeElement);
  const columns=getComputedStyle(grid).gridTemplateColumns.split(' ').length;
  const length=visible.length;
  if(tab>=0&&['ArrowLeft','ArrowRight'].includes(event.key)){
    event.preventDefault();
    const next=filters[(tab+(event.key==='ArrowRight'?1:-1)+filters.length)%filters.length];
    next.focus();
    next.click();
    return;
  }
  if(current<0 && tab<0 && document.activeElement!==document.body && document.activeElement!==launch && !browse.contains(document.activeElement))return;
  if(current<0 && event.key==='ArrowUp')return;
  event.preventDefault();
  let next;
  if(current<0){
    const from=visible.indexOf(active);
    next=event.key==='ArrowDown'?from:(from+(event.key==='ArrowRight'?1:-1)+length)%length;
  }else if(event.key==='ArrowUp'){
    if(current<columns){picker.querySelector('[aria-pressed="true"]').focus({preventScroll:true});return}
    next=current-columns;
  }else if(event.key==='ArrowDown'){
    next=current+columns;
    if(next>=length)next=Math.floor(current/columns)===Math.floor((length-1)/columns)?current%columns:length-1;
  }else next=(current+(event.key==='ArrowRight'?1:-1)+length)%length;
  visible[next].focus({preventScroll:true});
  reveal(visible[next]);
});

// La surface en relief bouge sans déplacer la zone cliquable.
function draw(){
  frame=0;
  if(!pointed)return;
  const box=pointed.getBoundingClientRect();
  const axis=v=>Math.min(1,Math.max(-1,v*2-1)).toFixed(3);
  pointed.style.setProperty('--x',axis((x-box.left)/box.width));
  pointed.style.setProperty('--y',axis((y-box.top)/box.height));
}
for(const card of covers){
  let previewOnTap=false;
  card.addEventListener('pointerdown',event=>{
    previewOnTap=event.pointerType==='touch'&&active!==card;
  });
  card.addEventListener('pointercancel',()=>{previewOnTap=false});
  card.addEventListener('click',event=>{
    if(event.detail&&previewOnTap&&!event.metaKey&&!event.ctrlKey&&!event.shiftKey){
      event.preventDefault();
      preview(card,true);
      reveal(card);
    }
    previewOnTap=false;
  });
  card.addEventListener('focus',()=>{
    if(!previewOnTap){
      clearHover();
      preview(card);
      if(card.matches(':focus-visible'))reveal(card);
    }
  });
  card.addEventListener('pointerenter',event=>{
    if(event.pointerType==='touch'||!canHover.matches)return;
    reset();
    pointed=card;
    card.setAttribute('data-pointed','');
  });
  card.addEventListener('pointermove',event=>{
    if(pointed!==card||event.pointerType==='touch')return;
    schedulePreview(card,event);
    if(motion.paused)return;
    x=event.clientX;
    y=event.clientY;
    if(!frame)frame=requestAnimationFrame(draw);
  },{passive:true});
  for(const event of ['pointerleave','pointercancel'])card.addEventListener(event,()=>{if(card===pointed)reset()});
}
launch.addEventListener('pointerenter',()=>{hoverOrigin=null;clearHover()});
addEventListener('blur',reset);
addEventListener('pagehide',reset);
canHover.addEventListener('change',reset);
motion.subscribe(paused=>{
  reset();
  if(!paused)return;
  for(const animation of feature.getAnimations({subtree:true}))animation.cancel();
  if(backdrop.lastElementChild)backdrop.replaceChildren(backdrop.lastElementChild);
});
function openLinkedGame(){
  const target=covers.find(card=>card.id===location.hash.slice(1));
  if(target?.hidden)filterGames('all');
  preview(target||visible[0]);
  if(target)requestAnimationFrame(()=>reveal(target));
}
document.body.dataset.arcade='ready';
feature.hidden=false;
picker.hidden=false;
browse.hidden=false;
document.querySelector('.keys').hidden=false;
openLinkedGame();
addEventListener('hashchange',openLinkedGame);

// Pixel art drawn at the scale of the viewport, with no animation loop.
// Keep the stars and the skyline in place when the page is repainted.
const canvas=document.querySelector('#night');
function night(){
  const scale=Math.max(2,Math.round(innerWidth/590));
  const w=canvas.width=Math.ceil(innerWidth/scale);
  const h=canvas.height=Math.ceil(innerHeight/scale);
  const c=canvas.getContext('2d');
  if(!c)return;
  let seed=177055;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const int=(from,to)=>Math.floor(from+(to-from)*random());
  const rect=(color,x,y,a=1,b=1)=>{
    c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b));
  };
  const gradient=c.createLinearGradient(0,0,0,h);
  for(const [p,color] of [[0,'#090927'],[.29,'#1b1552'],[.56,'#49238a'],[.73,'#9141aa'],[.82,'#e46e9f'],[1,'#513883']])gradient.addColorStop(p,color);
  rect(gradient,0,0,w,h);
  const glow=(x,y,r,color)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'#683eb300');
    rect(g,x-r,y-r,2*r,2*r);
  };
  glow(.74*w,h*.41,w*.34,'#4e53fe28');
  glow(.16*w,h*.62,w*.25,'#fe90ef22');
  for(let i=0;i<w*h*.0027;i++){
    const x=int(1,w),y=int(0,h*.78);
    if(Math.abs(x-w*.5)<w*.23 && y/h<.25 && y/h>.09)continue;
    const color=['#a4a8f877','#b3acff58','#f7bcf8bf','#8675e6b3'][i%4];
    rect(color,x,y);
    if(!(i%19)){
      glow(x,y,6,'#a087ff88');
      rect(color,x-1,y,3);rect(color,x,y-1,1,3);
      rect('#fff4fb',x,y);
    }
  }
  for(const [u,v] of [[.205,.206],[.873,.272],[.088,.445]]){
    const x=w*u,y=v*h;
    for(let i=0;i<18;i++)rect('rgba(158,160,255,'+(.82-.045*i)+')',x+i,y-i*.54);
    rect('#eee7ff',x,y,2);
  }
  // Wisps of cloud above the two banks of the city.
  for(let i=0;i<52;i++){
    const x=int(0,w),y=int(h*.42,h*.79),size=int(8,53);
    const pink=i%2?'#fe99da29':'#c383ff22';
    rect(pink,x,y,size,1);
    for(let j=0;j<size/7;j++){
      const high=int(1,5);
      rect(pink,x+int(0,size),y-high,int(3,14),high)
    }
  }
  // Stepped hills. The near roofs break up the repeating windows.
  for(let layer=0;layer<3;layer++){
    const color=['#823b99','#492976','#2a1c59'][layer];
    let slope=0;
    for(let x=0;x<w;x++){
      slope=slope*.94+(random()-.5)*1.5;
      const ridge=h*(.74+.045*layer+.032*Math.sin(x*.038+layer)+.012*Math.cos(x*.113-layer)+.064*Math.sin(Math.PI*x/w))+slope;
      rect(color,x,ridge,1,h);
    }
  }
  const lamp=['#da77bc','#8979ef','#9c52ba','#f9b687','#6fb4ed'];
  for(let layer=0;layer<4;layer++){
    const wall=['#482b83','#281953','#191441','#0a0923'][layer];
    const edge=['#66419e','#583484','#2b1d55','#1a1238'][layer];
    let x=-6;
    while(x<w){
      const size=int(5+layer*2,15+layer*6);
      const top=Math.round(h*(.767+layer*.061+.06*Math.sin(Math.PI*x/w))-int(0,Math.floor(h*(.132-layer*.015))));
      rect(wall,x,top,size,h);
      rect(edge,x,top,size,1);
      rect(edge,x,top,int(1,4),h);
      if(random()<.7)rect(wall,x+2,top-int(1,5),int(2,size*.65),5);
      if(random()<.36){
        const antenna=int(5,18);
        rect(wall,x+size*.7,top-antenna,1,antenna);
        rect('#ff739e',x+size*.7,top-antenna);
      }
      const light=lamp[int(0,lamp.length)];
      for(let y=top+3;y<h;y+=layer<=1?3:4){
        for(let i=3;i<size-1;i+=layer>=2?4:3){
          if(random()>.46)continue;
          rect(light+['72','cc','bb','70'][layer],x+i,y,layer==2?2:1,layer>=2?2:1);
        }
      }
      if(layer===2&&random()>.7)rect(light,x+1,top+2,size-2);
      x+=size+int(0,3);
    }
  }
  const haze=c.createLinearGradient(0,h*.77,0,h);
  haze.addColorStop(0,'#08072600');haze.addColorStop(1,'#080720f0');
  rect(haze,0,h*.77,w,h*.26);
}
night();
let timer;
addEventListener('resize',()=>{clearTimeout(timer);timer=setTimeout(night,90)});
