/* Plan Large — cinéma, jeux vidéo, séries et animation, dix titres par fresque. */
(() => {
 'use strict';
 const scenes=globalThis.PL_SCENES, E=globalThis.PL, $=id=>document.getElementById(id);
 const {icon}=window, NS='http://www.w3.org/2000/svg';
 const app=$('app'),stage=$('stage'),view=$('viewport'),world=$('world'),picture=$('picture'),shapes=$('shapes'),details=$('details'),panel=$('answer'),modal=$('modal'),body=$('modalBody');
 const offline=!!globalThis.PL_OFFLINE;
 const siteUrl='https://plan-large.emmanuel-galland117.chatgpt.site';
 const pages=!offline&&window.location?.origin==='https://egalland.github.io';
 const endpoint=(pages?siteUrl:'')+'/api/game';
 // Normal play uses HttpOnly cookies. A browser that refuses partitioned
 // cookies can opt into a separate, short-lived profile for this tab.
 const tabKey='plan-large.onglet.v1';
 let tabToken='',temporary=false;
 if(pages){
  $('pagesLinks').hidden=false;
  try{
   const saved=sessionStorage.getItem(tabKey);
   if(/^[a-f0-9]{64}$/.test(saved||''))tabToken=saved;
  }catch{}
 }
 function forgetTab(){
  if(!tabToken)return;
  tabToken='';
  try{sessionStorage.removeItem(tabKey)}catch{}
 }
 function newTab(){
  tabToken=Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
  try{sessionStorage.setItem(tabKey,tabToken)}catch{
   tabToken='';
   throw Error('Ce navigateur bloque le stockage. Ouvre Plan Large sur ChatGPT pour jouer.');
  }
 }
 // The portable edition supplies lazy blob URLs. Only tag network resources.
 if(!offline)for(const s of scenes){
  s.src+='?v='+s.rev;
  s.preview='vignettes/'+s.id+'.webp?v='+s.rev;
 }
 const KEY='plan-large.progress.v5',coarse=matchMedia('(hover: none), (pointer: coarse)');
 let store=true;
 function pref(k,defaultValue=''){
  try{return localStorage.getItem('plan-large.'+k)??defaultValue}catch{store=false;return defaultValue}
 }
 function remember(k,v){try{localStorage.setItem('plan-large.'+k,v)}catch{store=false}}
 // Legacy device saves remain on this device. The public API never imports them.
 let raw=offline?(pref('progress.v5',null)??pref('progress.v4',null)??pref('progress.v3',null)??pref('silhouettes.v2',null)):null;
 const likelyTouch=coarse.matches&&matchMedia('(max-width: 1050px)').matches;
 let progress=E.restore(raw,scenes),player=null,answers={},locked=false;
 let toastTimer=0,sound=pref('son','on')!=='off';
 let scene,board,cam=null,chosen=null,hover=null,kbd=null,show=likelyTouch,litSetByHand=false,usingTouch=likelyTouch;
 let showHint=false,showChoices=false,order=[],incorrect=new Set(),inputValue='',fullImmersive=false,returnFocus=null,coverBuilt=false;
 const activePointers=new Map(),layers=new Map(),preloads=new Map();
 let pressed=null,gesture=null,dragged=false,ignoreClick=false,pendingFrame=0;
 const num=n=>String(n).padStart(2,'0');
 const categories={
  cinema:{label:'Cinéma',unit:'film',plural:'films',symbol:'album',items:scenes.filter(s=>s.category==='cinema')},
  'jeux-video':{label:'Jeux vidéo',unit:'jeu',plural:'jeux',symbol:'pad',items:scenes.filter(s=>s.category==='jeux-video')},
  series:{label:'Séries',unit:'série',plural:'séries',symbol:'tv',items:scenes.filter(s=>s.category==='series')},
  animation:{label:'Animation',long:'Dessins animés et animés',unit:'dessin animé',plural:'dessins animés',symbol:'paint',items:scenes.filter(s=>s.category==='animation')}
 };
 const whole={label:'Général',unit:'titre',plural:'titres',symbol:'trophy',items:scenes};
 const info=key=>categories[key]||whole;
 let category='cinema';
 const edition=()=>categories[category];
 const isAnime=()=>category==='animation'&&scene?.anime;
 const unit=()=>isAnime()?'animé':edition().unit;
 const album=()=>edition().symbol;
 const foundWord=()=>category==='series'?'trouvée':'trouvé';
 const titleLabel=()=>category==='series'?'Titre de la série':isAnime()?'Titre de l’animé':'Titre du '+unit();
 function nextCategory(){
  const keys=Object.keys(categories),i=keys.indexOf(category);
  return [...keys.slice(i+1),...keys.slice(0,i)].find(k=>{
   const {found,max}=categoryScore(k);return found<max;
  });
 }
 const collectionTitle=()=>category==='animation'?'Mes titres':'Mes '+edition().plural;
 const howMany=(n,key=category,art=null)=>{
  if(key==='animation'&&art?.anime)return n+(n>1?' animés':' animé');
  if(key==='animation'&&!art)return n+(n>1?' titres':' titre');
  return n+' '+(n>1?info(key).plural:info(key).unit);
 };
 const inGroup=(items,id)=>items.find(s=>s.id===id);
 const categoryScore=(key=category,boards=progress.boards)=>E.summary(boards,scenes,key);
 function route(){
  const target=(window.location?.hash||'').slice(1).split('/');
  if(['animes','dessins-animes','dessins-animes-et-animes'].includes(target[0]))target[0]='animation';
  if(!Object.hasOwn(categories,target[0]))return null;
  return {key:target[0],id:target[1]};
 }
 const initialLink=route()||(!raw&&Object.hasOwn(categories,globalThis.PL_START)?{key:globalThis.PL_START}:null);
 function lastScene(key,id=null){
  const list=categories[key].items;
  const preferred=player&&!offline?pref('derniere-'+key,progress.last?.[key]):progress.last?.[key];
  return inGroup(list,id)||inGroup(list,preferred)||inGroup(list,progress.scene)||list[0];
 }
 function showCategory(key){
  if(!Object.hasOwn(categories,key)||key===category)return;
  changeScene(lastScene(key));
 }
 function updateAddress(){
  if(!window.history||!window.location)return;
  const hash='#'+category+'/'+scene.id;
  if(window.location.hash!==hash)try{window.history.replaceState(null,'',hash)}catch{}
 }
 function tabs(key,action,all=false){
  const options=all?['all',...Object.keys(categories)]:Object.keys(categories);
  return '<div class="editions switcher" role="group" aria-label="Catégorie">'+options.map(k=>
   '<button type="button" data-act="'+action+'" data-id="'+k+'" title="'+(info(k).long||info(k).label)+'" aria-pressed="'+(k===key)+'">'+icon(info(k).symbol)+'<span>'+info(k).label+'</span></button>').join('')+'</div>';
 }
 const points=n=>n.toLocaleString('fr-FR')+' pts';
 const txt=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function save(){
  if(!player)return;
  progress.scene=scene.id;
  progress.last[category]=scene.id;
  updateAddress();
  if(!offline){remember('derniere',scene.id);remember('derniere-'+category,scene.id);return}
  try{localStorage.setItem(KEY,JSON.stringify(progress));store=true}catch{store=false}
 }
 function toast(text){
  const node=$('toast');
  node.textContent=text;node.hidden=false;
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{node.hidden=true},3500);
 }
 const answerFor=f=>answers[f.id]||{};
 const titleOf=f=>answerFor(f).title||(category==='series'?'Série trouvée':category==='cinema'?'Film trouvé':isAnime()?'Animé trouvé':category==='animation'?'Dessin animé trouvé':'Jeu trouvé');
 function soundState(){
  const b=$('sound');
  b.innerHTML=icon(sound?'sound':'mute');
  b.setAttribute('aria-pressed',String(sound));
  b.setAttribute('aria-label',b.title=sound?'Couper le son':'Activer le son');
 }
 // Decoded on first interaction, to keep mobile audio available after the server reply.
 const buffers={},clips={},src=name=>globalThis.PL_SOUNDS?.[name]||'sons/'+name+'.mp3';
 let audioContext;
 function unlock(){
  if(!sound)return;
  try{
   const AudioCtx=window.AudioContext||window.webkitAudioContext;
   if(!AudioCtx)return;
   if(!audioContext){
    audioContext=new AudioCtx();
    for(const key of ['juste','rate']){
     buffers[key]=fetch(src(key)).then(r=>r.arrayBuffer()).then(b=>audioContext.decodeAudioData(b)).catch(()=>null);
    }
   }
   if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  }catch{}
 }
 async function playSound(key){
  if(!sound)return;
  unlock();
  const buffer=await buffers[key];
  if(!sound)return;
  try{
    if(buffer&&audioContext?.state==='running'){
     const source=audioContext.createBufferSource(),gain=audioContext.createGain();
     gain.gain.value=key==='juste'?.87:.65;
     source.buffer=buffer;source.connect(gain);gain.connect(audioContext.destination);
     source.start();
    }else{
     const clip=clips[key]??=new Audio(src(key));clip.currentTime=0;
     await clip.play();
    }
  }catch{}
 }
 function flash(elem,cls){
  if(!elem)return;
  elem.classList.remove(cls);void elem.getBoundingClientRect();elem.classList.add(cls);
  elem.addEventListener('animationend',()=>elem.classList.remove(cls),{once:true});
 }
 function celebrate(f){
  const n=$('burst'),x=cam.x+cam.k*f.anchor[0]+view.offsetLeft,y=cam.y+cam.k*f.anchor[1]+view.offsetTop;
  n.style.setProperty('--x',x+'px');n.style.setProperty('--y',y+'px');
  n.innerHTML=Array.from({length:14},(_,i)=>{
   const a=2*Math.PI*i/14,len=32+(i%4)*14;
   return '<b style="--dx:'+Math.round(Math.cos(a)*len)+'px;--dy:'+Math.round(Math.sin(a)*len)+'px;--angle:'+Math.round(a*180/Math.PI)+'deg"></b>';
  }).join('');
  flash(n,'pop');flash(layers.get(f.id),'glad');flash($('points').parentElement,'countup');
 }
 async function api(data=null,query=''){
   let response,d;
   try{
    const headers=tabToken?{'X-Plan-Session':tabToken}:{};
    if(data)headers['Content-Type']='application/json';
    response=await fetch(endpoint+query,{cache:'no-store',credentials:tabToken?'omit':pages?'include':'same-origin',
     signal:AbortSignal.timeout(12000),headers,redirect:'error',referrerPolicy:'same-origin',
     ...(data?{method:'POST',body:JSON.stringify(data)}:{})});
    d=await response.json();
   }catch{throw Error('Connexion interrompue. Réessaie dans un instant.')}
   if(!response.ok){
    if(d.profile){activate(d.profile);if(data?.action!=='begin'&&data?.action!=='register')toast(d.error)}
    if(response.status===401)requestAlias(d.error||'Choisis un pseudo pour jouer.');
    if(pages&&d.blocked&&!tabToken){
     temporary=true;
     cookie.checked=false;
     $('consent').querySelector('span').textContent='J’accepte de jouer dans cet onglet seulement.';
     $('privacy').textContent='Ton score et ton pseudo resteront publics. Tu perdras l’accès au profil en fermant l’onglet ou après 12 h sans jouer. Pour le garder, utilise le site ChatGPT.';
     play.firstChild.nodeValue='Jouer dans cet onglet ';
    }
    throw Error(d.error||'Le jeu ne répond pas.');
   }
   return d;
 }
 const entrance=$('entrance'),start=$('start'),alias=$('alias'),cookie=$('cookie'),startError=$('startError'),play=$('play');
 const nameRule='Utilise 3 à 20 caractères, avec au moins une lettre. Essaie un autre pseudo si ce nom est réservé.';
 function poster(){
  const link=route()||initialLink||(!offline&&!pref('derniere')?{key:'animation'}:null);
  const s=link?lastScene(link.key,link.id):inGroup(scenes,progress.scene)||scenes[0];
  const cat=info(s.category);
  document.body.dataset.category=s.category;
  $('entry-art').style.setProperty('--poster','url("'+s.src+'")');
  $('entry-edition').textContent=(cat.long||cat.label)+'  ·  '+num(cat.items.indexOf(s)+1)+' / '+cat.items.length;
  $('entry-scene').textContent=s.name;
  document.title='Plan Large — '+cat.label;
  if(pages)$('originProfile').href=siteUrl+'/'+(link?'#'+link.key+'/'+s.id:'');
 }
 function activate(profile,link=route()||initialLink){
  if(!profile?.nickname)return requestAlias();
  player=progress=profile;
  answers=offline?E.reveal(progress.boards,scenes):profile.answers;
  const id=offline?progress.scene:pref('derniere',progress.scene);
  const target=link?lastScene(link.key,link.id):inGroup(scenes,id)||inGroup(scenes,progress.scene)||scenes[0];
  entrance.hidden=true;app.inert=false;
  document.body.classList.remove('at-entrance');
  start.hidden=true;
  alias.value='';cookie.checked=false;startError.textContent='';
  changeScene(target);
  $('entry-art').style.setProperty('--poster','none');
 }
 function checkEntry(){
  const valid=E.normalizeNickname(alias.value);
  const error=alias.value.trim().length>=3&&!valid;
  alias.setAttribute('aria-invalid',String(!!error));
  startError.textContent=error?nameRule:'';
  play.disabled=!valid||(!offline&&!cookie.checked);
 }
 function requestAlias(message=''){
  forgetTab();
  if(modal.open)modal.close();
  if(player){
   progress=E.restore(null,scenes);
   player=null;answers={};raw=null;
   scene=board=cam=hover=kbd=chosen=null;
   cleanupPointers();layers.clear();details.replaceChildren();
   panel.hidden=true;panel.replaceChildren();body.replaceChildren();
   $('covers').replaceChildren();$('toast').hidden=true;$('nick').textContent='';
   $('points').textContent='0';app.classList.remove('answering');
  }
  app.inert=true;entrance.hidden=false;document.body.classList.add('at-entrance');
  poster();
  $('connecting').hidden=true;$('reconnect').hidden=true;start.hidden=false;
  $('consent').hidden=offline;cookie.required=!offline;cookie.checked=false;
  if(offline)$('privacy').textContent=store?'Ton pseudo et tes scores restent sur cet appareil.':'Stockage bloqué. Ta partie sera perdue à la fermeture de cette page.';
  checkEntry();
  if(message)startError.textContent=message;
  if(!likelyTouch)alias.focus({preventScroll:true});
 }
 function savedNickname(){
  try{return E.normalizeNickname(JSON.parse(raw)?.nickname)?.nickname}catch{return null}
 }
 async function connect(){
  if(offline){
   const nickname=savedNickname();
   if(nickname)activate({...progress,nickname});
   else requestAlias();
   return;
  }
  $('reconnect').hidden=true;$('connecting').hidden=false;
  $('connecting').textContent='Ouverture du jeu…';
  try{
   const {profile}=await api();
   if(profile)activate(profile);
   else requestAlias();
  }catch(e){
   $('connecting').textContent=e.message;
   $('reconnect').hidden=false;
  }
 }
 $('reconnect').addEventListener('click',connect);
 start.addEventListener('input',checkEntry);
 start.addEventListener('submit',async e=>{
  e.preventDefault();
  if(locked||player||start.hidden)return;
  checkEntry();if(play.disabled)return;
  const {nickname}=E.normalizeNickname(alias.value);
  const cookieAccepted=cookie.checked;
  locked=true;play.disabled=alias.disabled=cookie.disabled=true;start.setAttribute('aria-busy','true');
  try{
   if(offline)activate({...progress,nickname});
   else{
    if(temporary){if(!tabToken)newTab()}
    else await api({action:'begin',nickname,cookieAccepted});
    const result=await api({action:'register',nickname,cookieAccepted});
    activate(result.profile,route()||{key:'animation'});
   }
  }catch(e){
   if(!player){checkEntry();startError.textContent=e.message}
  }finally{
   locked=false;alias.disabled=cookie.disabled=false;start.removeAttribute('aria-busy');
   if(!player&&!likelyTouch){alias.focus({preventScroll:true});alias.select()}
  }
 });
 async function attempt(move,guess){
  if(!player||!chosen||solved(chosen)||locked)return;
  const current=chosen,s=scene,p=progress,dest=answers;
  const req={scene:s.id,film:current.id,move,guess};
  locked=true;unlock();panel.setAttribute('aria-busy','true');
  try{
   let update;
   if(offline){
    const target=globalThis.PL_OFFLINE.find(item=>item.id===s.id),result=E.move(board,target,req);
    update={result,board,answers:E.reveal({[s.id]:board},[target])};
   }else update=await api({...req,action:'play',revision:p.revision});
   p.boards[s.id]=update.board;
   if(!offline)p.revision=update.revision;
   Object.assign(dest,update.answers);
   if(p!==progress)return;
   if(scene===s)board=update.board;
   save();score();paint();
   const r=update.result;
   if(chosen!==current||scene!==s){if(r.type==='correct')toast(titleOf(current)+' · +'+points(r.delta));return}
   if(r.type==='correct'||r.type==='done'){
    success(r.type==='correct');
    if(r.type==='correct'){playSound('juste');celebrate(current)}
   }else if(r.type==='wrong'){
    if(move==='choice'){
     incorrect.add(order.indexOf(guess));renderOptions();
     if(byKeys)$('choices').querySelector(':enabled')?.focus({preventScroll:true});
    }else{
     $('title').setAttribute('aria-invalid','true');
     $('title').focus({preventScroll:true});$('title').select();
    }
    $('feedback').innerHTML=icon('close')+'<strong>Raté !</strong> '+(r.delta?'−'+points(-r.delta):'Essaie encore.');
    flash(panel,'shake');flash(layers.get(current.id),'oops');playSound('rate');
   }else if(r.type==='hint')toggleHint();
   else if(r.type==='choices')toggleChoices();
   if(!solved(current))prices();
  }catch(error){
   if(!player)return;
   if($('feedback')&&chosen===current)$('feedback').textContent=error.message;
   else toast(error.message);
  }finally{locked=false;panel.removeAttribute('aria-busy')}
 }
 const say=message=>{$('live').textContent=message};
 const solved=f=>!!f&&board.done.includes(f.id);
 const count=()=>categoryScore().found;
 const maximum=()=>categoryScore().max;
 const maxAll=whole.items.reduce((n,s)=>n+s.films.length,0);
 const done=()=>board.done.length===scene.films.length;
 const nextScene=delta=>{
  const list=edition().items;
  return list[(list.indexOf(scene)+delta+list.length)%list.length];
 };
 const unfinished=()=>edition().items.map((_,i)=>nextScene(i+1)).find(s=>progress.boards[s.id].done.length<s.films.length);
 const pictureOnly=()=>getComputedStyle(app).display!=='flex';
 const findFilm=id=>scene.films.find(f=>f.id===id);
 const act=(action,label,symbol='',style='',attrs='')=>'<button type="button" class="action '+style+'" data-act="'+action+'" '+attrs+'>'+(symbol?icon(symbol):'')+txt(label)+'</button>';
 function crop(s,x,y,mag,ratio=1.1){
  const halfX=50/mag,halfY=halfX*s.w/(s.h*ratio);
  const a=E.clamp(x,halfX,100-halfX),b=E.clamp(y,halfY,100-halfY);
  return '<img alt="" draggable="false" src="'+txt(s.src)+'" style="width:'+mag*100+'%;left:50%;top:50%;transform:translate(-'+a+'%,-'+b+'%)">';
 }
 function vignette(f,point=null){
  const [a,b,c,d]=f.box,[x,y]=point||f.anchor,m=E.clamp(scene.w/(Math.max(c-a,(d-b)*1.12)*.88),3.7,10.5);
  return '<span class="crop">'+crop(scene,100*x/scene.w,100*y/scene.h,m)+'</span>';
 }
 function covers(key=category){
  return info(key).items.map((s,i)=>{
   const b=progress.boards[s.id],n=b.done.length,all=n===s.films.length;
   return '<button class="cover'+(s===scene?' current':'')+'" data-act="scene" data-id="'+s.id+'" style="--color:'+s.color+'" '+(scene===s?'aria-current="true"':'')+' aria-label="'+txt(s.name+', '+howMany(n,key,s)+' sur 10, '+points(E.score(b)))+'">'+
    '<span class="art-crop"><img loading="lazy" decoding="async" src="'+txt(s.preview||s.src)+'" alt=""><span class="chip">'+(all?icon('check'):'')+n+' / 10</span></span>'+
    '<span class="cover-foot"><span>'+num(i+1)+'</span>'+txt(s.name)+'</span><span class="style">'+txt(s.style)+'<em>'+points(E.score(b))+'</em></span></button>';
  }).join('');
 }
 function shelf(){
  if(!coverBuilt&&getComputedStyle($('shelf')).display!=='none'){
   $('covers').innerHTML=covers();coverBuilt=true;
  }
  $('shelfTitle').textContent=edition().long||edition().label;
  $('total').textContent=count()+' / '+maximum()+' '+(category==='animation'?'titres':edition().plural);
 }
 function score(){
  const n=board.done.length;
  $('count').textContent=n+' / 10';
  $('collection-icon').innerHTML=icon(album());
  $('count').parentElement.setAttribute('aria-label',collectionTitle()+', '+n+' sur 10, '+points(E.score(board)));
  $('count').parentElement.title=scene.name+' · '+points(E.score(board));
  $('meter').innerHTML=scene.films.map((_,i)=>'<b class="'+(i<n?'on':'')+'"></b>').join('');
  $('meter').classList.toggle('all',done());
  const total=E.total(progress.boards);
  $('points').textContent=total.toLocaleString('fr-FR');
  $('points').parentElement.setAttribute('aria-label',(offline?'Mon score':'Classement général')+' · '+points(total));
  $('points').parentElement.title=(offline?'Mon score':'Classement général')+' · '+points(total);
  $('nick').textContent=player.nickname;
  $('profile').setAttribute('aria-label',$('profile').title='Mon profil · '+player.nickname);
  coverBuilt=false;shineUI();shelf();
 }
 function shineUI(){
  const btn=$('shine');
  $('shineText').textContent=done()?'Terminé':show?'Masquer':'Éclairer';
  btn.title=done()?'Les dix '+(isAnime()?'animés':edition().plural)+' sont '+foundWord()+'s':show?'Masquer les zones restantes':'Éclairer les zones restantes';
  btn.setAttribute('aria-label',btn.title);
  btn.setAttribute('aria-pressed',String(show&&!done()));
  btn.disabled=done();
  const active=kbd||hover||chosen;
  const found=solved(active);
  const el=$('instruction');
  el.classList.toggle('known',!!found);
  if(found)el.textContent='✓ '+titleOf(active)+' · '+points(E.value(board,active.id));
  else if(done())el.textContent=count()===maximum()?howMany(maximum())+' '+foundWord()+'s !':'Fresque terminée · '+points(E.score(board));
  else if(chosen)el.textContent='';
  else if(!count())el.textContent=usingTouch?'Touche une silhouette pour jouer.':'Clique sur un détail lumineux.';
  else el.textContent=edition().label+' · '+count()+' / '+maximum();
 }
 function paint(){
  for(const f of scene.films){
    const node=layers.get(f.id);
    node.classList.toggle('hot',hover===f||kbd===f);
    node.classList.toggle('selected',chosen===f);
    node.classList.toggle('found',solved(f));
    node.classList.toggle('lit',!!(show&&!solved(f)&&!chosen&&kbd!==f&&hover!==f));
    node.setAttribute('aria-label',solved(f)?titleOf(f)+' • '+foundWord():f.subject);
    node.setAttribute('aria-pressed',String(chosen===f));
  }
  cursor();shineUI();
 }
 function cursor(){
  view.style.cursor=(activePointers.size&&dragged)?'grabbing':hover?'pointer':cam?.z>1.001?'grab':'default';
 }
 function setHover(f){
  if(!player||hover===f)return;
  hover=f;paint();
 }
 function outlines(){
  layers.clear();details.replaceChildren();
  for(const f of scene.films){
   const g=document.createElementNS(NS,'g');
   g.dataset.id=f.id;g.setAttribute('role','button');g.setAttribute('tabindex','0');
   const d=E.path(f);
   for(const cls of ['haze','rim','line']){
    const path=document.createElementNS(NS,'path');
    path.setAttribute('class',cls);
    path.setAttribute('d',d);g.append(path);
   }
   g.addEventListener('focus',()=>{
    kbd=f;setHover(null);
    if(cam&&!onScreen(f))center(f);
    paint();
   });
   g.addEventListener('blur',()=>{if(kbd===f){kbd=null;paint()}});
   g.addEventListener('keydown',e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();openFilm(f,true)}
   });
   g.addEventListener('click',e=>{if(!e.detail){e.stopPropagation();openFilm(f,true)}});
   details.append(g);layers.set(f.id,g);
  }
  paint();
 }
 function renderCamera(){
  world.style.transform='translate3d('+cam.x+'px,'+cam.y+'px,0) scale('+cam.k+')';
  const soften=E.clamp(1/Math.max(1,cam.k),.28,1);
  if(world.style.getPropertyValue?.('--scale-light')!==String(soften)){
    world.style.setProperty('--scale-light',String(soften));
    $('light').querySelector('feGaussianBlur').setAttribute('stdDeviation',7*soften);
    $('edge').querySelector('feGaussianBlur').setAttribute('stdDeviation',2.1*soften);
  }
  $('level').textContent=Math.round(cam.z*100)+' %';
  $('level').previousElementSibling.disabled=cam.z<=1.001;
  $('level').nextElementSibling.disabled=cam.z>=4.999;
  world.classList.toggle('pixel',scene.pixel&&cam.k>1.08);
  cursor();
 }
 function size(reset=false){
  if(!scene)return;
  const {w:W,h:H}=scene;
  const room=stage.getBoundingClientRect();
  const portraitFull=document.body.classList.contains('immersive')&&!pictureOnly();
  const base=Math.min(room.width/W,pictureOnly()?room.height/H:Infinity);
  if(!base||!isFinite(base))return;
  const w=W*base,h=portraitFull?Math.max(H*base,Math.min(w*1.34,window.innerHeight*(chosen?0.34:0.66))):H*base;
  view.style.width=w+'px';view.style.height=h+'px';
  const keep=cam&&!reset&&cam.W===W&&cam.H===H;
  const z=keep?cam.z:(portraitFull?h/(H*base):1);
  cam=E.camera(W,H,w,h,z,keep?cam.dx*w/cam.w:0,keep?cam.dy*w/cam.w:0);
  renderCamera();shineUI();
  shelf();
 }
 function resize(){
  cancelAnimationFrame(pendingFrame);
  pendingFrame=requestAnimationFrame(()=>{size();if(chosen)placePanel()});
 }
 function zoom(mult,x,y){
  if(!cam)return;
  setHover(null);
  cam=E.zoom(cam,mult,x,y);renderCamera();shineUI();
  if(chosen)placePanel();
 }
 function center(f){
  const [x,y]=f.anchor,z=cam.z,scale=cam.k;
  cam=E.camera(scene.w,scene.h,cam.w,cam.h,z,(scene.w/2-x)*scale,(scene.h/2-y)*scale);
  renderCamera();
 }
 function onScreen(f){
  const [a,b]=f.anchor,x=a*cam.k+cam.x,y=b*cam.k+cam.y;
  return x>=0&&y>=0&&x<=cam.w&&y<=cam.h;
 }
 function loadPicture(){
  const loader=$('loading'),src=scene.src;
  loader.hidden=false;loader.textContent='Ouverture de la fresque…';
  picture.alt=scene.about;
  picture.onload=()=>{
   if(!player||picture.getAttribute('src')!==src)return;
   loader.hidden=true;
   const next=nextScene(1);
   if(!offline&&!navigator.connection?.saveData&&!preloads.has(next.id)){
    if(preloads.size>1)preloads.clear();
    const pic=new Image();pic.fetchPriority='low';pic.src=next.src;preloads.set(next.id,pic);
   }
  };
  picture.onerror=()=>{loader.innerHTML='<button data-act="retry">Réessayer d’ouvrir la fresque</button>'};
  picture.src=src;
  $('ambience').style.setProperty('--art','url("'+src+'")');
  if(picture.complete&&picture.naturalWidth)loader.hidden=true;
 }
 function changeScene(s){
  if(!s||!player)return;
  if(modal.open)modal.close();
  panel.hidden=true;panel.replaceChildren();app.classList.remove('answering');
  chosen=hover=kbd=cam=null;
  cleanupPointers();
  scene=s;board=progress.boards[s.id];category=s.category;
  document.body.dataset.category=category;
  for(const key of Object.keys(categories))$('cat-'+key).setAttribute('aria-pressed',String(key===category));
  document.title='Plan Large — '+edition().label+' · '+s.name;
  $('number').textContent=num(edition().items.indexOf(s)+1);$('name').textContent=s.name;
  $('name').parentElement.setAttribute('aria-label',s.name+' · Les '+edition().items.length+' fresques · '+edition().label);
  view.setAttribute('aria-label',s.name+' · '+s.about);
  world.style.width=s.w+'px';world.style.height=s.h+'px';
  shapes.setAttribute('viewBox','0 0 '+s.w+' '+s.h);
  shapes.setAttribute('width',s.w);shapes.setAttribute('height',s.h);
  loadPicture();outlines();
  size(true);score();
  save();say(s.name+'. '+howMany(board.done.length,category,s)+' sur dix.');
  window.scrollTo({top:0,behavior:'instant'});
 }
 let clickPoint=null,byKeys=false;
 function placePanel(){
  if(!cam||!chosen)return;
  const [x,y]=clickPoint||chosen.anchor;
  const px=x*cam.k+cam.x,py=y*cam.k+cam.y;
  panel.dataset.edge=px<cam.w/2?'right':'left';
  panel.dataset.v=py<cam.h/2?'bottom':'top';
 }
 function dismiss(refocus=false){
  if(!chosen)return;
  const old=chosen;
  panel.hidden=true;panel.replaceChildren();app.classList.remove('answering');
  chosen=null;clickPoint=null;
  if(document.body.classList.contains('immersive')&&!pictureOnly())size();
  paint();shineUI();shelf();
  if(refocus&&byKeys)layers.get(old.id)?.focus({preventScroll:true});
  byKeys=false;
 }
 const closeButton=()=>'<button class="square close" type="button" aria-label="Fermer" title="Fermer" data-act="close">'+icon('close')+'</button>';
 function header(label){
  return '<div class="panel-head">'+vignette(chosen,clickPoint)+'<div class="panel-name"><div class="eyebrow">'+txt(label)+'</div><h2 id="panelTitle"><span id="available"></span></h2></div>'+closeButton()+'</div>';
 }
 // Les liens d’affiches ne sont fournis qu’avec les réponses validées.
 function workPoster(f,small=false){
  const art=answerFor(f).card?.poster;
  if(!art)return '';
  const alt=(category==='jeux-video'?'Jaquette de ':'Affiche de ')+titleOf(f);
  const image='<img class="work-art" referrerpolicy="no-referrer" decoding="async" '+
   (small?'loading="lazy" ':'')+'src="'+txt(art.image)+'" alt="'+(small?'':txt(alt))+'">';
  if(small)return image;
  return '<a class="poster" href="'+txt(art.url)+'" target="_blank" rel="noopener noreferrer" title="'+txt(art.credit||alt)+'">'+
    image+'<span>'+txt(art.source)+'</span></a>';
 }
 // Une panne de la source ne doit masquer ni le titre, ni les crédits.
 document.addEventListener('error',e=>{
  const image=e.target;
  if(image?.classList?.contains('work-art'))(image.closest('.poster')||image).remove();
 },true);
 function discovery(label,card){
  const line=(name,value)=>'<div><dt>'+txt(name)+'</dt> <dd>'+txt(value)+'</dd></div>';
  let credits='';
  if(card){
   credits=line(card.credit,card.by);
   if(card.cast?.length)credits+=line(card.voices?'Voix':'Avec',card.cast.join(', '));
   else if(card.studio)credits+=line('Studio',card.studio);
   else if(card.genre)credits+=line('Genre',card.genre);
  }
  const year=card?'<time datetime="'+txt(card.year)+'">'+txt(card.year)+'</time>':'';
  return '<div class="discovery">'+workPoster(chosen)+
   '<div class="panel-name"><div class="eyebrow won">'+icon('check')+txt(label)+'</div>'+
   '<h2 id="panelTitle">'+txt(titleOf(chosen))+' '+year+'</h2>'+
   (credits?'<dl class="credits">'+credits+'</dl>':'')+'</div>'+closeButton()+'</div>';
 }
 function openFilm(f,keyboard=false,point=null){
  if(!f||!player)return;
  if(f===chosen){
   $('title')?.focus({preventScroll:true});
   return;
  }
  if(modal.open)modal.close();
  if(keyboard&&cam&&!onScreen(f))center(f);
  if(locked)return;
  unlock();
  chosen=f;byKeys=keyboard;hover=null;kbd=null;clickPoint=point;showHint=false;showChoices=false;
  order=[];incorrect=new Set();inputValue='';
  app.classList.add('answering');
  if(document.body.classList.contains('immersive')&&!pictureOnly()){
    size();
    if(!onScreen(chosen))center(chosen);
  }
  placePanel();paint();shineUI();
  panel.hidden=false;panel.scrollTop=0;
  panel.classList.remove('matched','shake','lift');
  if(solved(f))return success(false);
  panel.innerHTML=header((category==='series'?'Quelle ':'Quel ')+unit()+' ?')+
    '<form id="guess" novalidate autocomplete="off"><div class="entry">'+
    '<label class="sr" for="title">'+titleLabel()+'</label><input id="title" type="text" inputmode="text" autocapitalize="sentences" enterkeyhint="send" autocomplete="off" autocorrect="off" spellcheck="false" aria-describedby="feedback" placeholder="'+titleLabel()+'…" maxlength="150">'+
    '<button class="submit" id="submit" aria-label="Valider" type="submit" disabled><span>Valider</span>'+icon('arrow')+'</button></div></form>'+
    '<div id="choices" hidden></div><p class="message" id="feedback" role="status" aria-live="polite"></p>'+
    '<div id="hint" hidden role="status"></div><div class="actions">'+act('hint','Indice','lamp','','aria-pressed="false" aria-controls="hint"')+act('choices','Voir 4 choix','list','','aria-pressed="false" aria-controls="choices"')+'</div>';
  prices();
  $('guess').addEventListener('submit',e=>{e.preventDefault();submitTitle()});
  $('title').addEventListener('input',()=>{
   inputValue=$('title').value;$('submit').disabled=!inputValue.trim();
   $('title').removeAttribute('aria-invalid');$('feedback').textContent='';
  });
  // Synchronous focus also opens the touch keyboard on a direct tap.
  $('title').focus({preventScroll:true});
  keepInputVisible();
 }
 function keepInputVisible(){
  if(!chosen||panel.hidden||!window.visualViewport)return;
  const input=$('title');if(!input||document.activeElement!==input)return;
  const vv=window.visualViewport;
  const rect=input.getBoundingClientRect();
  if(rect.bottom>vv.height+vv.offsetTop-8||rect.top<vv.offsetTop+8){
   input.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'});
  }
 }
 function submitTitle(){
  if(!chosen||solved(chosen))return;
  const input=$('title'),guess=input.value.trim();
  if(!E.clean(guess)){input.focus({preventScroll:true});return}
  attempt('answer',guess);
 }
 function prices(){
  const price=(kind)=>{const n=E.cost(board,chosen.id,kind);return n?'<small>−'+n+'</small>':''};
  $('available').textContent=points(E.value(board,chosen.id));
  const h=panel.querySelector('[data-act=hint]'),c=panel.querySelector('[data-act=choices]');
  h.innerHTML=icon('lamp')+(showHint?'Masquer':'Indice')+price('hint');
  c.innerHTML=showChoices?icon('pen')+'Écrire':icon('list')+'4 choix'+price('choices');
  h.setAttribute('aria-pressed',String(showHint));c.setAttribute('aria-pressed',String(showChoices));
 }
 function hint(){
  if(!chosen||solved(chosen)||locked)return;
  if(!answerFor(chosen).hint)return attempt('hint');
  toggleHint();prices();
 }
 function toggleHint(){
  showHint=!showHint;
  $('hint').textContent=showHint?answerFor(chosen).hint:'';
  $('hint').hidden=!showHint;
  $('feedback').textContent='';
  if(showHint)panel.scrollTop=panel.scrollHeight;
 }
 function choices(){
  if(!chosen||solved(chosen)||locked)return;
  if(!answerFor(chosen).options)return attempt('choices');
  toggleChoices();prices();
 }
 function renderOptions(){
  $('choices').innerHTML=order.map((title,i)=>'<button data-act="pick" data-id="'+i+'" class="choice" type="button" '+(incorrect.has(i)?'disabled':'')+'>'+txt(title)+'</button>').join('');
 }
 function toggleChoices(){
  showChoices=!showChoices;
  $('guess').hidden=showChoices;$('choices').hidden=!showChoices;
  $('feedback').textContent='';
  shineUI();
  if(showChoices){
   if(!order.length)order=answerFor(chosen).options;
   incorrect=new Set((answerFor(chosen).removed||[]).map(title=>order.indexOf(title)));
   renderOptions();
   if(byKeys)$('choices').querySelector(':enabled')?.focus({preventScroll:true});
  }else{
   $('title').value=inputValue;$('title').removeAttribute('aria-invalid');
   $('title').focus({preventScroll:true});keepInputVisible();
  }
  panel.scrollTop=0;
 }
 function choose(i){
  if(chosen&&!solved(chosen)&&showChoices&&order[i]&&!incorrect.has(i))attempt('choice',order[i]);
 }
 function success(fresh){
  const final=count()===maximum(),won=E.value(board,chosen.id),film=answerFor(chosen);
  const overall=E.solvedCount(progress.boards)===maxAll;
  const label=(fresh?'Bien vu !  +':'Déjà '+foundWord()+' · ')+points(won);
  let buttons=act('close','Continuer','arrow','dark wide');
  if(done())buttons='<div class="complete-row">'+act('collection',collectionTitle(),album())+(overall?act('ranking','Mon score','trophy','dark'):final?act('other-category',info(nextCategory()).label,info(nextCategory()).symbol,'dark'):act('continue','Fresque suivante','arrow','dark'))+'</div>';
  const badge=done()?'<div class="done-score">'+icon('trophy')+(overall?maxAll+' / '+maxAll+' · '+points(E.total(progress.boards)):final?maximum()+' / '+maximum()+' · '+points(categoryScore().points):'10 / 10 · '+points(E.score(board)))+'</div>':'';
  panel.innerHTML=discovery(label,film.card)+badge+
    (film.why?'<details class="why"><summary>Le clin d’œil</summary><p>'+txt(film.why)+'</p></details>':'')+buttons;
  panel.classList.add('matched');panel.scrollTop=0;
  if(fresh)flash(panel,'lift');
  if(byKeys||fresh)panel.querySelector('.dark')?.focus({preventScroll:true});
  shineUI();
  if(fresh)say(label+'. '+titleOf(chosen)+(film.card?' · '+film.card.year:''));
 }
 function openDialog(viewName,title,html){
  if(!modal.open)returnFocus=document.activeElement;
  modal.dataset.view=viewName;$('modalName').textContent=title;body.innerHTML=html;
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  modal.querySelector('[data-act=modal-close]').focus({preventScroll:true});
 }
 function gallery(key=category){
  const totals=categoryScore(key);
  openDialog('gallery',info(key).long||'Les fresques',tabs(key,'filter-series')+'<div class="headline">'+icon(info(key).symbol)+'<span><strong>'+totals.found+' / '+totals.max+'</strong> '+(key==='animation'?'titres':info(key).plural)+'</span><strong>'+points(totals.points)+'</strong></div><div class="covers">'+covers(key)+'</div>');
 }
 function collection(){
  const found=board.done.map(findFilm);
  const list=found.map(f=>{
   const note=[board.assisted.includes(f.id)?'4 choix':'',board.hints.includes(f.id)?'Indice':'',board.misses[f.id]?board.misses[f.id]+' erreur'+(board.misses[f.id]>1?'s':''):''].filter(Boolean).join(' · ');
   return '<li class="list-item"><button data-act="review" data-id="'+f.id+'">'+workPoster(f,true)+'<span>'+txt(titleOf(f))+'<small>'+txt(note||'Premier essai')+'</small></span><b>'+points(E.value(board,f.id))+'</b></button></li>';
  });
  const left=10-list.length;
  openDialog('collection',collectionTitle(),'<div class="headline"><span>'+txt(scene.name)+' · <strong>'+found.length+' / 10</strong></span><strong>'+points(E.score(board))+'</strong></div><ol class="list">'+list.join('')+'</ol>'+
   (left?'<p class="missing">'+howMany(left,category,scene)+' à découvrir</p>':'')+
   '<div class="chooser">'+act('ranking',offline?'Mon score':'Classement','trophy','ghost')+act('gallery','Fresques','grid','accent')+'</div>');
 }
 function help(){
  const line=(i,t,p)=>'<div class="guide-line">'+icon(i)+'<div><strong>'+t+'</strong>'+p+'</div></div>';
  openDialog('help','Comment jouer ?',line('spark',howMany(10,category,scene)+' par fresque',usingTouch?'Touche une silhouette. Pince pour zoomer.':'Clique sur un détail lumineux et saisis le titre. Molette pour zoomer, glisser pour se déplacer.')+
  line('pen','Les petites fautes sont permises.','Les sigles, les titres courts et les titres originaux sont souvent acceptés.')+
  line('star','100 points par '+unit(),'−10 par erreur, −20 pour l’indice et −40 pour les quatre choix. Une aide se paie une seule fois. Essais illimités, minimum zéro.')+
  line('check','Déjà '+foundWord(),'Touche une silhouette verte pour relire sa fiche, ou passe par le compteur pour retrouver tes découvertes.')+
  line('trophy',(maxAll*100).toLocaleString('fr-FR')+' points en jeu',offline?'Ton score reste dans ce navigateur.':'Le classement général additionne tes points des quatre catégories. Chacune peut rapporter 20 000 points.')+
  '<details class="art-sources"><summary>Crédits des affiches et jaquettes</summary>'+
  '<p>Les images restent hébergées par leurs sources. Ouvre l’affiche d’une fiche pour consulter sa provenance. Les droits appartiennent aux titulaires respectifs.</p>'+
  '<p>Les liens vers les séries sont sélectionnés et associés aux titres à partir de <a href="https://www.tvmaze.com/api" target="_blank" rel="noreferrer">TVmaze</a>. Cette sélection de données est sous licence <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.fr" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.</p>'+
  '<p>Jaquettes et visuels promotionnels via LaunchBox et IGDB. Affiches d’époque via Wikimedia Commons. Les liens vers les affiches de films proviennent d’index publics issus de TMDB.</p>'+
  '<a href="https://www.themoviedb.org/" rel="noreferrer" target="_blank"><img loading="lazy" referrerpolicy="no-referrer" width="90" alt="TMDB" src="https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg"></a>'+
  '<p lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</p></details>'+
  act('modal-close','Jouer','arrow','accent wide'));
 }
 const onlineButton=()=>'<a class="action accent wide" href="'+siteUrl+'#'+category+'/'+scene.id+'" rel="noopener" target="_blank">Jouer en ligne '+icon('arrow')+'</a>';
 function stats(boards,label,key='all',split=false){
  const result=categoryScore(key,boards);
  const detail=split?'<div class="summary-pair">'+Object.keys(categories).map(k=>{
   const part=categoryScore(k,boards);
   return '<div>'+icon(info(k).symbol)+'<span>'+info(k).label+'<small>'+part.found+' / '+part.max+'</small></span><b>'+points(part.points)+'</b></div>';
  }).join('')+'</div>':'';
  return '<div class="points-box"><span>'+txt(label)+'<small>'+result.found+' / '+result.max+' '+info(key).plural+'</small></span><strong>'+points(result.points)+'</strong></div>'+detail;
 }
 function playerModal(rename=false){
  if(!player)return;
  if(!rename){
   const note=offline?(store?'Ton pseudo et tes scores restent sur cet appareil. Le classement est disponible en ligne.':'Le stockage est bloqué. Tes résultats seront perdus en fermant cette page.'):
    tabToken?'Cette partie reste accessible dans cet onglet pendant 12 h après ta dernière action. Ton pseudo et tes scores resteront publics après la fermeture.':
    'Le cookie conserve ton profil pendant 180 jours après ta dernière action. Si tu l’effaces, tu perds l’accès à ce profil.';
   openDialog('profile','Mon profil',stats(player.boards,player.nickname,'all',true)+
    (offline?onlineButton():act('ranking','Classement','trophy','accent wide'))+
    '<div class="mini-actions">'+act('rename','Changer de pseudo','pen')+act('erase','Supprimer le profil')+'</div>'+
    '<p class="note">'+note+'</p>');
   return;
  }
  openDialog('rename','Changer de pseudo',
   '<form id="enrol"><label for="nickname">'+(offline?'Pseudo':'Pseudo public')+'</label>'+
   '<input id="nickname" name="nickname" type="text" autocomplete="nickname" autocorrect="off" spellcheck="false" maxlength="20" required minlength="3" placeholder="3 à 20 caractères" value="'+txt(player.nickname)+'">'+
   '<p id="enrolError" role="alert"></p><button class="action accent wide" type="submit" id="join" disabled>Enregistrer</button></form>');
  const name=$('nickname'),form=$('enrol'),button=$('join'),error=$('enrolError');
  const validate=()=>{
   const value=E.normalizeNickname(name.value);
   button.disabled=!value||value.nickname===player.nickname;
   error.textContent=!value&&name.value.trim().length>=3?nameRule:'';
  };
  form.addEventListener('input',validate);validate();name.focus({preventScroll:true});name.select();
  form.addEventListener('submit',async e=>{
   e.preventDefault();if(locked||!player||button.disabled)return;
   const nickname=E.normalizeNickname(name.value)?.nickname;if(!nickname)return;
   locked=true;button.disabled=name.disabled=true;form.setAttribute('aria-busy','true');
   try{
    if(offline){player.nickname=nickname;save()}
    else{
     const r=await api({action:'rename',revision:player.revision,nickname});
     player.revision=r.profile.revision;player.nickname=r.profile.nickname;
    }
    score();modal.close();toast('Ton pseudo a été modifié.');
   }catch(e){
    if(player&&modal.open&&error.isConnected){validate();error.textContent=e.message}
   }finally{locked=false;name.disabled=false;form.removeAttribute('aria-busy')}
  });
 }
 let rankingRequest=0,rankingKey='all';
 async function ranking(page=0,key='all'){
  if(offline)return playerModal();
  const ticket=++rankingRequest;
  rankingKey=key;
  const name=key==='all'?'Classement général':'Classement · '+info(key).label;
  const filters=tabs(key,'filter-ranking',true);
  const totals=categoryScore(key),max=totals.max;
  openDialog('ranking',name,filters+'<div role="status" class="headline">Chargement…</div>');
  try{
   const r=await api(null,'?view=ranking&page='+page+'&category='+key);
   if(!modal.open||modal.dataset.view!=='ranking'||ticket!==rankingRequest)return;
   const row=a=>'<li class="rank-line'+(a.nickname===player?.nickname?' me':'')+'"><span>'+a.place+'</span><strong>'+txt(a.nickname)+'</strong><span>'+a.found+'/'+max+'</span><b>'+points(a.points)+'</b></li>';
   const mine=r.mine&&!r.rows.some(p=>p.nickname===r.mine.nickname);
   const intro=r.mine?'':'<p class="note">Trouve '+(key==='series'?'ta première série':key==='animation'?'ton premier titre':'ton premier '+info(key).unit)+' pour entrer au classement.</p>';
   const pages=(page||r.more)?'<div class="chooser">'+act('rpage','Précédent','left','ghost','data-page="'+(page-1)+'" '+(!page?'disabled':''))+act('rpage','Suivant','right','ghost','data-page="'+(page+1)+'" '+(!r.more?'disabled':''))+'</div>':'';
   body.innerHTML=filters+(r.rows.length?'<ol class="ranks">'+r.rows.map(row).join('')+'</ol>':'<div class="empty-rank">'+icon('trophy')+'<strong>La première place est libre.</strong></div>')+
    (mine?'<ol class="ranks personal">'+row(r.mine)+'</ol>':'')+pages+intro+
    '<p class="note">'+info(key).items.length+' fresques · '+howMany(max,key)+' · '+(max*100).toLocaleString('fr-FR')+' points</p>';
  }catch(e){if(modal.dataset.view==='ranking'&&ticket===rankingRequest)body.innerHTML=filters+'<p>'+txt(e.message)+'</p>'+act('filter-ranking','Réessayer','replay','accent wide','data-id="'+key+'"')}
 }
 function erase(){
  if(!player)return;
  openDialog('erase','Supprimer mon profil ?','<p>Le pseudo '+txt(player.nickname)+', les titres trouvés et tous les points seront effacés définitivement.</p><div class="chooser">'+act('profile','Annuler','','ghost')+act('destroy','Supprimer','','danger')+'</div>');
 }
 async function destroy(){
  if(locked||!player||modal.dataset.view!=='erase')return;
  locked=true;
  try{
   if(offline){
    // Leave a tombstone so deleted progress cannot return from older device saves.
    if(store)localStorage.setItem(KEY,'{}');
    for(const k of ['progress.v4','progress.v3','silhouettes.v2']){
     try{localStorage.removeItem('plan-large.'+k)}catch{}
    }
   }else{
    await api({action:'delete',confirm:true,revision:player.revision});
    for(const k of ['derniere',...Object.keys(categories).map(id=>'derniere-'+id)]){
     try{localStorage.removeItem('plan-large.'+k)}catch{}
    }
   }
   requestAlias('Profil supprimé.');
  }catch(e){if(modal.open)modal.close();if(player)toast(e.message)}
  finally{locked=false}
 }
 function position(e){
  const r=view.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top};
 }
 function findAt(p,touch=false){
  if(!cam||!$('loading').hidden||p.x<0||p.y<0||p.x>cam.w||p.y>cam.h)return null;
  const x=(p.x-cam.x)/cam.k,y=(p.y-cam.y)/cam.k;
  if(x<0||y<0||x>scene.w||y>scene.h)return null;
  return E.locate(scene.films,x,y,(touch?7:1.6)/cam.k);
 }
 function cleanupPointers(){
  activePointers.clear();pressed=null;gesture=null;dragged=false;ignoreClick=false;
 }
 function device(e){
  if(e.pointerType!=='mouse'&&e.pointerType!=='touch'&&e.pointerType!=='pen')return;
  const touch=e.pointerType==='touch';
  if(usingTouch===touch)return;
  usingTouch=touch;
  if(!litSetByHand){show=touch;paint()}
  shineUI();
 }
 function pair(){
  const [a,b]=[...activePointers.values()];
  if(!a||!b)return null;
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,len:Math.max(4,Math.hypot(a.x-b.x,a.y-b.y))};
 }
 view.addEventListener('mousedown',e=>{
  // A compatibility mouse event on mobile must not steal focus from the answer.
  if(e.button===0&&!e.target.closest('button'))e.preventDefault();
 });
 view.addEventListener('pointerdown',e=>{
  if(!player||e.button!==0||!cam||!$('loading').hidden)return;
  device(e);
  const p=position(e);
  view.setPointerCapture?.(e.pointerId);
  activePointers.set(e.pointerId,p);
  if(activePointers.size===1){
   pressed=p;dragged=false;ignoreClick=false;
   setHover(findAt(p,usingTouch));
  }else{
   gesture=pair();dragged=true;ignoreClick=true;setHover(null);
  }
  if(e.pointerType!=='touch')e.preventDefault();
 });
 view.addEventListener('pointermove',e=>{
  if(!player||!cam||modal.open)return;
  const p=position(e),last=activePointers.get(e.pointerId);
  if(!last){
   if(e.pointerType!=='touch'&&!activePointers.size){
    device(e);const f=findAt(p);
    if(kbd&&f!==kbd){layers.get(kbd.id)?.blur();kbd=null}
    setHover(f);
   }
   return;
  }
  activePointers.set(e.pointerId,p);
  if(activePointers.size>=2){
   const q=pair();
   if(gesture&&q)cam=E.zoom(cam,q.len/gesture.len,gesture.x,gesture.y,q.x-gesture.x,q.y-gesture.y);
   gesture=q;renderCamera();shineUI();return;
  }
  if(!dragged&&pressed&&Math.hypot(p.x-pressed.x,p.y-pressed.y)>(usingTouch?8:4)){dragged=true;setHover(null)}
  if(dragged&&cam.z>1){
   cam=E.camera(cam.W,cam.H,cam.w,cam.h,cam.z,cam.dx+p.x-last.x,cam.dy+p.y-last.y);
   renderCamera();
  }
 });
 function pointerEnd(e,abort){
  if(!activePointers.has(e.pointerId))return;
  activePointers.delete(e.pointerId);
  if(view.hasPointerCapture?.(e.pointerId))view.releasePointerCapture(e.pointerId);
  if(activePointers.size){
   gesture=pair();dragged=true;ignoreClick=true;
   return;
  }
  const p=position(e),tap=!abort&&!ignoreClick&&!dragged&&pressed&&Math.hypot(p.x-pressed.x,p.y-pressed.y)<(usingTouch?12:6);
  cleanupPointers();
  if(tap){
   const f=findAt(p,usingTouch);
   if(f)openFilm(f,false,[(p.x-cam.x)/cam.k,(p.y-cam.y)/cam.k]);
   else dismiss();
  }else if(chosen)placePanel();
  setHover(!abort&&!usingTouch?findAt(p):null);
  cursor();
 }
 view.addEventListener('pointerup',e=>pointerEnd(e,false));
 for(const name of ['pointercancel','lostpointercapture'])view.addEventListener(name,e=>pointerEnd(e,true));
 view.addEventListener('pointerleave',()=>{if(!activePointers.size)setHover(null)});
 view.addEventListener('contextmenu',e=>{if(usingTouch)e.preventDefault()});
 view.addEventListener('wheel',e=>{
  if(!player||!cam||modal.open||e.ctrlKey&&!e.deltaY)return;
  e.preventDefault();
  const p=position(e);
  zoom(Math.exp(-E.clamp(e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?cam.h:1),-270,270)*.0023),p.x,p.y);
  if(!usingTouch)setHover(findAt(p));
 },{passive:false});
 function fullState(){
  const n=!!(document.fullscreenElement||fullImmersive),b=$('full');
  b.innerHTML=icon(n?'exit':'full');
  b.setAttribute('aria-label',b.title=n?'Quitter le plein écran':'Plein écran');
  document.body.classList.toggle('immersive',n);
  size(true);resize();
 }
 async function full(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(fullImmersive)fullImmersive=false;
   else if(document.fullscreenEnabled&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
   else fullImmersive=true;
  }catch{fullImmersive=!fullImmersive}
  fullState();
 }
 document.addEventListener('fullscreenchange',fullState);
 document.addEventListener('click',e=>{
  if(!player)return;
  const b=e.target.closest('[data-act]');if(!b||b.disabled)return;
  const id=b.dataset.id;
  if(locked&&!['close','modal-close','sound','fit','full','plus','minus'].includes(b.dataset.act))return;
  switch(b.dataset.act){
   case 'category':return showCategory(id);
   case 'other-category':return showCategory(nextCategory());
   case 'filter-series':return gallery(id);
   case 'filter-ranking':return ranking(0,id);
   case 'profile':return playerModal();
   case 'rename':return playerModal(true);
   case 'erase':return erase();
   case 'destroy':return destroy();
   case 'ranking':return ranking();
   case 'rpage':return ranking(Number(b.dataset.page),rankingKey);
   case 'sound':sound=!sound;remember('son',sound?'on':'off');soundState();if(sound)playSound('juste');return;
   case 'prev':return changeScene(nextScene(-1));
   case 'next':return changeScene(nextScene(1));
   case 'continue':return changeScene(unfinished()||nextScene(1));
   case 'scene':return changeScene(scenes.find(s=>s.id===id));
   case 'review':{
    const f=findFilm(id);
    if(f&&solved(f)){modal.close();dismiss();if(!onScreen(f))center(f);openFilm(f,e.detail===0)}
    return;
   }
   case 'gallery':return gallery();
   case 'help':return help();
   case 'collection':return collection();
   case 'retry':return loadPicture();
   case 'modal-close':return modal.close();
   case 'close':return dismiss(true);
   case 'hint':return hint();
   case 'choices':return choices();
   case 'pick':return choose(Number(id),b);
   case 'plus':return zoom(1.38);
   case 'minus':return zoom(1/1.38);
   case 'fit':return zoom(1/cam.z);
   case 'full':return full();
   case 'shine':{
    if(chosen)dismiss();
    show=!show;litSetByHand=true;shineUI();paint();return;
   }
  }
 });
 modal.addEventListener('click',e=>{
  if(e.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
 });
 modal.addEventListener('close',()=>{
  if(returnFocus?.isConnected&&document.activeElement===document.body)returnFocus.focus({preventScroll:true});
  returnFocus=null;
 });
 document.addEventListener('keydown',e=>{
  if(!player||modal.open||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(e.key==='Escape'){
   if(chosen){e.preventDefault();dismiss(true)}
   else if(fullImmersive){fullImmersive=false;fullState()}
   else if(cam?.z>1)zoom(1/cam.z);
   return;
  }
  if(e.target.closest('input,textarea,select,[contenteditable=true]')||!cam)return;
  switch(e.key){
   case '+':case '=':zoom(1.25);break;
   case '-':zoom(.8);break;
   case '0':zoom(1/cam.z);break;
   case '?':help();break;
   case 'ArrowLeft':case 'ArrowRight':case 'ArrowDown':case 'ArrowUp':
    if(cam.z>1){
     const x=e.key==='ArrowRight'?-1:e.key==='ArrowLeft'?1:0,y=e.key==='ArrowDown'?-1:e.key==='ArrowUp'?1:0;
     cam=E.camera(cam.W,cam.H,cam.w,cam.h,cam.z,cam.dx+x*cam.w*.15,cam.dy+y*cam.h*.15);
     renderCamera();setHover(null);if(chosen)placePanel();
    }else return;
    break;
   default:return;
  }
  e.preventDefault();
 });
 window.addEventListener('blur',()=>{cleanupPointers();setHover(null)});
 window.addEventListener('resize',resize);
 window.visualViewport?.addEventListener('resize',()=>requestAnimationFrame(keepInputVisible));
 if(window.ResizeObserver)new ResizeObserver(resize).observe(stage);
 soundState();app.inert=true;poster();
 window.addEventListener('hashchange',()=>{
  if(!player){poster();return}
  const link=route();
  if(link)changeScene(lastScene(link.key,link.id));
 });
 connect();
})();
