/* Plan Large — Titres français et internationaux, géométrie des silhouettes. */
(() => {
 'use strict';
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(n,hi));
 function normalizeNickname(raw){
  if(typeof raw!=='string')return null;
  const nickname=raw.normalize('NFKC').trim().replace(/ +/g,' ');
  if(!/^[a-zA-Z0-9À-ÖØ-öø-ÿŒœ][a-zA-Z0-9À-ÖØ-öø-ÿŒœ _-]{1,18}[a-zA-Z0-9À-ÖØ-öø-ÿŒœ]$/.test(nickname))return null;
  const canonical=nickname.toLowerCase().replaceAll('œ','oe').replaceAll('æ','ae').replaceAll('ß','ss')
    .normalize('NFD').replace(/[\p{M} _-]/gu,'');
  if(canonical.length<3||!/[a-z]/.test(canonical)||/^(?:admin(?:istrateur)?|moderateur|planlarge|staff|support|moderation|systeme|equipeplanlarge)\d*$/.test(canonical))return null;
  return {nickname,canonical};
 }
 const roman={i:1,ii:2,iii:3,iv:4,v:5,vi:6,vii:7,viii:8,ix:9,x:10,xi:11,xii:12};
 const digits={deux:2,trois:3,quatre:4,cinq:5,six:6,sept:7,huit:8,neuf:9,dix:10,onze:11,douze:12,deuxieme:2,troisieme:3,quatrieme:4,cinquieme:5,'5eme':5,'5e':5};
 function clean(raw){
   return String(raw??'').slice(0,200).trim().toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ß/g,'ss')
    .normalize('NFD').replace(/\p{M}/gu,'').replace(/×/g,' x ').replace(/&/g,' et ').replace(/[^a-z0-9]+/g,' ').trim()
    .replace(/\s(?:de |par )?(?:steven )?spielberg$/,'')
    .replace(/(\b[a-z]{2,}) (i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)$/,(_,word,n)=>word+' '+roman[n]);
 }
 const label=raw=>clean(raw).replace(/^(?:(?:c est |je pense a )?(?:le film |le jeu video |le jeu |jeu video |la serie |le dessin anime |dessin anime |l anime |anime |le manga |manga )|c est |je pense a )(?=.)/,'');
 function variants(raw){
   const all=label(raw);
   if(!all)return [];
   if(all.length===1)return [all]; // Exact single-character titles, e.g. the French series H.
   const words=all.split(' ');
   const bare=all.replace(/^(?:la|le|les|l|un|une|des|du|the|an|a) /,'');
   const out=new Set([all.replaceAll(' ',''),bare.replaceAll(' ','')]);
   const lights=words.filter(w=>!['a','an','de','du','d','un','une','des','le','la','les','l','au','aux','et','the','of','and','to','en'].includes(w));
   if(lights.join('').length>=5)out.add(lights.join(''));
   for(const form of [words,lights]){
    // Dotted acronyms followed by a Roman episode (e.g. G.T.A. V).
    const tail=form[form.length-1];
    if(form.length>1&&Object.hasOwn(roman,tail)){
     const trunk=form.slice(0,-1).join('');
     if(trunk.length>=2)out.add(trunk+roman[tail]);
    }
    const v=form.map(w=>Object.hasOwn(digits,w)?digits[w]:w).join('');
    if(v.length>=5)out.add(v);
   }
   return [...out].filter(v=>v.length>=2);
 }
 function distance(a,b){
   let prev,last=Array.from({length:b.length+1},(_,i)=>i);
   for(let i=1;i<=a.length;i++){
    const row=[i];
    for(let j=1;j<=b.length;j++){
     let d=Math.min(last[j]+1,row[j-1]+1,last[j-1]+(a[i-1]===b[j-1]?0:1));
     if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d=Math.min(d,prev[j-2]+1);
     row.push(d);
    }
    prev=last;last=row;
   }
   return last[b.length];
 }
 const cache=new WeakMap();
 function tokens(f){
   if(!cache.has(f))cache.set(f,[...new Set([f.title,...f.aliases].flatMap(variants))]);
   return cache.get(f);
 }
 function similarity(f,entries){
   let best=0;
   for(const token of tokens(f))for(const word of entries){
     if(word===token)return 1;
     const n=Math.min(word.length,token.length);
     // No fuzzy acronyms or franchise numbers. Normal words tolerate
     // insertions, missing letters, misspellings and adjacent reversals.
     const limit=n<4?0:n<8?1:n<14?2:n<21?3:4;
     if(!limit||Math.abs(word.length-token.length)>limit||word.replace(/\D/g,'')!==token.replace(/\D/g,''))continue;
     const cost=distance(word,token);
     if(cost>limit)continue;
     if(n===4&&(word.length!==token.length||[...word].sort().join('')!==[...token].sort().join('')))continue;
     best=Math.max(best,1-cost/Math.max(word.length,token.length));
   }
   return best;
 }
 const lookup=new WeakMap();
 function exactTitle(films,entries){
   if(!lookup.has(films)){
     const byName=new Map();
     for(const film of films)for(const token of tokens(film)){
       const old=byName.get(token);
       byName.set(token,old===undefined||old===film?film:null);
     }
     lookup.set(films,byName);
   }
   const matches=new Set(entries.map(entry=>lookup.get(films).get(entry)).filter(Boolean));
   if(matches.size===1)return matches.values().next().value;
   return null;
 }
 function identify(films,guess){
   const entries=variants(guess);
   if(!entries.length)return null;
   const exact=exactTitle(films,entries);
   if(exact&&!conflict(exact,guess))return exact;
   let best=0,result=null;
   for(const film of films){
    if(conflict(film,guess))continue;
    const value=similarity(film,entries);
    if(value>best){best=value;result=film;}
    else if(value===best)result=null;
   }
   return result;
 }
 function conflict(film,guess){
   if(!film.reject)return false;
   const normalized=label(guess).replaceAll(' ','');
   return film.reject.some(title=>label(title).replaceAll(' ','')===normalized);
 }
 function accepts(film,guess){return !conflict(film,guess)&&similarity(film,variants(guess))>0}
 const PRICES=Object.freeze({answer:10,choice:10,hint:20,choices:40});
 const fresh=()=>({done:[],hints:[],assisted:[],misses:{},removed:{}});
 const safeCount=n=>Number.isSafeInteger(n)&&n>=0?Math.min(n,1000000):0;
 function decode(input,scene){
  const board=fresh();
  for(const key of ['done','hints','assisted']){
   const a=input?.[key];
   if(Array.isArray(a))board[key]=[...new Set(a.filter(id=>scene.films.some(f=>f.id===id)))];
  }
  for(const f of scene.films){
   const n=safeCount(input?.misses?.[f.id]);
   if(n)board.misses[f.id]=n;
   const bad=input?.removed?.[f.id];
   if(board.assisted.includes(f.id)&&Array.isArray(bad)){
    board.removed[f.id]=[...new Set(bad.filter(v=>[0,1,2].includes(v)))];
   }
  }
  return board;
 }
 function restore(source,scenes){
  let raw;
  try {raw=JSON.parse(source)}catch{}
  const boards={};
  for(const s of scenes)boards[s.id]=decode(raw?.boards?.[s.id],s);
  const current=scenes.find(s=>s.id===raw?.scene)||scenes[0];
  const last={};
  for(const s of scenes){
    const type=s.category||'cinema';
    if(!last[type]||raw?.last?.[type]===s.id)last[type]=s.id;
  }
  last[current.category||'cinema']=current.id;
  return {scene:current.id,boards,last};
 }
 function value(board,id){
  return Math.max(0,100-PRICES.answer*safeCount(board.misses[id])-(board.hints.includes(id)?PRICES.hint:0)-(board.assisted.includes(id)?PRICES.choices:0));
 }
 const score=board=>board.done.reduce((s,id)=>s+value(board,id),0);
 const total=boards=>Object.values(boards).reduce((n,b)=>n+score(b),0);
 const solvedCount=boards=>Object.values(boards).reduce((n,b)=>n+b.done.length,0);
 function summary(boards,scenes,category='all'){
  let points=0,found=0,max=0;
  for(const s of scenes){
   if(category!=='all'&&s.category!==category)continue;
   max+=s.films.length;
   const b=boards[s.id];
   if(b){points+=score(b);found+=b.done.length}
  }
  return {points,found,max};
 }
 function cost(board,id,move){
  if(board.done.includes(id)||(move==='hint'&&board.hints.includes(id))||(move==='choices'&&board.assisted.includes(id)))return 0;
  return Math.min(value(board,id),PRICES[move]||0);
 }
 function move(board,scene,op){
  const film=scene.films.find(f=>f.id===op?.film);
  if(!film)throw new RangeError('Zone inconnue.');
  const id=film.id,kind=op.move,old=value(board,id);
  if(board.done.includes(id))return {type:'done',delta:0,changed:false};
  if(kind==='hint'||kind==='choices'){
   const used=kind==='hint'?board.hints:board.assisted;
   if(used.includes(id))return {type:kind,delta:0,changed:false};
   used.push(id);
   return {type:kind,delta:value(board,id)-old,changed:true};
  }
  if(!['choice','answer'].includes(kind))throw new RangeError('Action inconnue.');
  if(typeof op.guess!=='string'||op.guess.length>150||!clean(op.guess))throw new RangeError('Saisis un titre.');
  const guess=op.guess;
  if(kind==='choice'&&(!board.assisted.includes(id)||![film.title,...film.others].includes(guess)))throw new RangeError('Choix indisponible.');
  const rejected=film.others.indexOf(guess);
  if(kind==='choice'&&rejected>=0){
    const removed=board.removed[id]??=[];
    if(removed.includes(rejected))return {type:'wrong',delta:0,changed:false};
    removed.push(rejected);
  }
  if(rejected===-1&&accepts(film,guess)){
    board.done.push(id);
    return {type:'correct',delta:old,changed:true};
  }
  board.misses[id]=safeCount(board.misses[id])+1;
  return {type:'wrong',delta:value(board,id)-old,changed:true};
 }
 function reveal(boards,scenes){
  const answers={};
  for(const scene of scenes){
   const b=boards[scene.id];if(!b)continue;
   for(const f of scene.films){
    const {id}=f;
    if(b.done.includes(id)){
      answers[id]={title:f.title,why:f.why,card:f.card};
      continue;
    }
    const a={};
    if(b.hints.includes(id))a.hint=f.hint;
    if(b.assisted.includes(id)){
      a.options=[...f.others,f.title];
      for(let i=3;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));[a.options[i],a.options[j]]=[a.options[j],a.options[i]];
      }
      a.removed=(b.removed[id]||[]).map(i=>f.others[i]);
    }
    if(a.options||a.hint)answers[id]=a;
   }
  }
  return answers;
 }
 function camera(W,H,w,h,z,dx=0,dy=0){
  const base=Math.min(w/W,h/H)||1;
  z=clamp(z,1,5);
  const k=base*z;
  const mx=Math.max(0,(k*W-w)/2),my=Math.max(0,(k*H-h)/2);
  dx=clamp(dx,-mx,mx);dy=clamp(dy,-my,my);
  return {W,H,w,h,z,k,dx,dy,x:(w-W*k)/2+dx,y:(h-H*k)/2+dy};
 }
 function zoom(c,mul,x=c.w/2,y=c.h/2,ox=0,oy=0){
  const z=clamp(c.z*mul,1,5),r=z/c.z;
  return camera(c.W,c.H,c.w,c.h,z,(x-c.w/2)*(1-r)+c.dx*r+ox,(y-c.h/2)*(1-r)+c.dy*r+oy);
 }
 // Vector outlines use original painting coordinates. Same paths govern
 // pointer selection, keyboard focus, touch padding and the luminous paint.
 function inside(x,y,ring){
  let inRing=false;
  for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
    const u=ring[i],v=ring[i+1],a=ring[j],b=ring[j+1];
    if(((v>y)!==(b>y))&&x<(a-u)*(y-v)/(b-v)+u)inRing=!inRing;
  }
  return inRing;
 }
 function hit(f,x,y){
  let yes=false;
  for(const ring of f.paths)if(inside(x,y,ring))yes=!yes;
  return yes;
 }
 function edge(x,y,ring){
   let d2=Infinity;
   for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
     const u=ring[j],v=ring[j+1],a=ring[i]-u,b=ring[i+1]-v;
     const t=clamp(((x-u)*a+(y-v)*b)/(a*a+b*b||1),0,1);
     d2=Math.min(d2,(x-u-a*t)**2+(y-v-b*t)**2);
   }
   return Math.sqrt(d2);
 }
 function locate(films,x,y,pad=0){
   let nearest=null,best=pad;
   for(const f of films){
     const [a,b,c,d]=f.box;
     if(x<a-pad||x>c+pad||y<b-pad||y>d+pad)continue;
     if(hit(f,x,y))return f;
     for(const ring of f.paths){
       const dist=edge(x,y,ring);
       if(dist<=best){nearest=f;best=dist}
     }
   }
   return nearest;
 }
 const path=f=>f.paths.map(r=>'M'+r.join(' ')+'Z').join(' ');
 globalThis.PL={normalizeNickname,clean,variants,identify,accepts,tokens,distance,restore,fresh,decode,value,cost,score,total,solvedCount,summary,move,reveal,clamp,camera,zoom,inside,hit,locate,path};
})();
