'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const {chapters, lab, values, rights}=DATA;
const esc=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const rich=s=>esc(s).replace(/~([^~]+)~/g,'<code>$1</code>');
const ico=(name,size=21,fill='none')=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" stroke="currentColor" fill="'+fill+'" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+ICONS[name]+'</svg>';
const pic='<span class="headpic">'+ico('Lightbulb',21)+'</span>';
const cover='<img class="cover" src="track.webp" alt="Yuna, en haori à damier, entre une vague et un tourbillon de flammes sous la pleine lune.">';
// Display order and the permanent progress IDs are intentionally separate.
const routeSteps=chapters.flatMap((ch,c)=>ch.levels.map((L,n)=>({c,n,L})));
const basics=routeSteps.filter(step=>step.c<4);
const readySong=()=>state.previousUnlock||basics.every(({L})=>state.done.includes(L.id));
const firstOf=c=>routeSteps.findIndex(step=>step.c===c);
const introUrl='defi/1/1';
const annotationUrl='defi/1/annotation';
const declarationUrl='labo/variables';
const song=()=>'<div class="song"><strong>'+wave()+' Minuit 32</strong><span>Le morceau caché · 32 s</span><audio preload="none" controls src="minuit.mp3" aria-label="Écouter le morceau original Minuit 32"></audio></div>';
const btn=(a,t,cls='primary',more='')=>'<button class="'+cls+'" data-act="'+a+'" '+more+'>'+t+'</button>';
const link=(a,t,cls='link')=>'<a href="#'+a+'" class="'+cls+'">'+t+'</a>';
const page=$('#main'), modal=$('#modal');
const storageKey='pythonfm:1';
let memory=true, state={done:[],selection:[0,1,2,3],session:null,last:null,best:null};
try{Object.assign(state,JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{memory=false}
// An already unlocked track remains available after lessons are added.
if(state.previousUnlock===undefined)state.previousUnlock=Array.from({length:12},(_,i)=>i).every(i=>state.done.includes(i));
// A second lesson tab can finish a different challenge between two saves.
function readProgress(){
 try{
  const saved=JSON.parse(localStorage.getItem(storageKey)||'null');
  if(Array.isArray(saved?.done))return saved;
 }catch{memory=false}
}
function save(reset=false){
 const other=reset?null:readProgress();
 if(other){
  state.done=[...new Set([...state.done,...other.done])];
  state.previousUnlock=state.previousUnlock||Boolean(other.previousUnlock);
  state.annotationDone=Boolean(state.annotationDone||other.annotationDone);
 }
 try{localStorage.setItem(storageKey,JSON.stringify(state))}catch{memory=false}
}
const systemMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
const motionOn=()=>!systemMotion?.matches&&state.motion!==false;
function applyMotion(){
 document.documentElement?.setAttribute('data-motion',motionOn()?'on':'off');
}
applyMotion();
systemMotion?.addEventListener?.('change',()=>{
 applyMotion();
 if(modal.open&&modal.querySelector('[data-act="motion"]'))progress();
});
const announce=s=>{$('#live').textContent=s};
const count=c=>chapters[c].levels.filter(L=>state.done.includes(L.id)).length;
const next=(c=-1)=>{
 const index=routeSteps.findIndex(step=>(c<0||c===step.c)&&!state.done.includes(step.L.id));
 return index===-1?undefined:index;
};
const lurl=i=>'defi/'+(routeSteps[i].c+1)+'/'+(routeSteps[i].n+1);
const title=t=>{document.title=t+' · Python FM'};
const params=()=>location.hash.replace(/^#/,'').split('/');
const nav=[['parcours','BookOpen','Parcours'],['labo','FlaskConical','Labo'],['examen','ClipboardCheck','Examen'],['memo','NotepadText','Mémo']];
let activeNav='';
function topbar(active){
 if(activeNav===active){points();return}
 activeNav=active;
 $('#nav').innerHTML=nav.map(([key,i,n])=>'<a href="#'+key+'" '+(active===key?'aria-current="page"':'')+'>'+ico(i,20)+n+'</a>').join('');
 points();
}
function points(gain=false){
 $('#points').setAttribute('data-gain',String(gain));
 $('#points').innerHTML=flower(22)+'<span>'+state.done.length+' <span>/ '+routeSteps.length+'</span></span>';
 $('#points').setAttribute('aria-label','Ma progression, '+state.done.length+(state.done.length===1?' défi réussi':' défis réussis')+' sur '+routeSteps.length);
}
function dialog(t,body){
 modal.innerHTML='<div class="row spread"><h2 id="modalTitle">'+t+'</h2>'+btn('close',ico('X'),'square','aria-label="Fermer" autofocus')+'</div>'+body;
 if(!modal.open)modal.showModal();
}
function progress(){
 dialog('Ta progression','<p>Chaque défi du parcours compte une fois. Le défi facultatif sur les annotations est hors score.</p>'+(readySong()?song():'<p class="unlock">Termine les quatre premiers chapitres pour écouter le morceau caché de Yuna.</p>')+
 chapters.map((c,i)=>link(lurl(next(i)??firstOf(i)),c.name+'<b>'+count(i)+' / '+c.levels.length+' '+flower(18)+'</b>','stat')).join('')+
 '<p class="muted small">'+(memory?'Ta progression reste dans ce navigateur.':'Ce navigateur ne permet pas de garder ta progression après fermeture.')+'</p>'+
 '<div class="motionRow"><span>'+(systemMotion?.matches?'Mouvements réduits sur cet appareil':'Animations')+'</span>'+
 btn('motion','<i aria-hidden="true"></i>'+(motionOn()?'Activées':'Désactivées'),'motionSwitch','role="switch" aria-label="Animations" aria-checked="'+motionOn()+'" '+(systemMotion?.matches?'disabled':''))+'</div>'+
 (state.done.length||state.annotationDone||state.session||state.last?btn('clear','Effacer ma progression','quiet danger'):''));
}
function home(){
 title('Ton parcours');
 let upcoming=next(),started=state.done.length>0, complete=upcoming===undefined;
 let sub=complete?'Les '+routeSteps.length+' défis sont terminés. Teste tes acquis sans indice.':started?'Prochain défi · '+routeSteps[upcoming].L.title:'Apprends Python avec Yuna et retrouve le morceau caché du train fantôme.';
 page.innerHTML='<section class="hero">'+cover+embers+'<div class="heroText"><h1><img class="logotype" src="title.webp" alt="La piste fantôme"></h1><p>'+esc(sub)+'</p><div class="heroActions">'+
 link(complete?'examen':lurl(upcoming),ico('Play',17,'currentColor')+(complete?'Examen blanc':started?'Reprendre':'Commencer'),'primary heroBtn')+fullPdf(true)+(readySong()?btn('listen',wave(19)+' Écouter','listen'):'')+'</div></div></section>'+
 '<div class="row spread pathHead"><h2>'+flower(25)+'Ton parcours</h2><i class="pathRule"></i><div class="trackText"><span>'+chapters.filter((ch,i)=>count(i)===ch.levels.length).length+' / '+chapters.length+' chapitres</span><div class="track"><i style="width:'+100*state.done.length/routeSteps.length+'%"></i></div></div></div>'+
 '<div class="grid">'+chapters.map((c,i)=>{
 let done=count(i);
 return link(lurl(next(i)??firstOf(i)),art(i)+'<div class="cardTop"><div class="cardCopy"><span class="kicker">Chapitre 0'+(i+1)+(i>3?' <span class="extra">Bonus</span>':'')+'</span><h3>'+c.name+'</h3></div></div><p>'+c.desc+'</p><div class="miniline"><span class="segments" aria-hidden="true">'+c.levels.map(L=>'<i class="'+(state.done.includes(L.id)?'filled':L===routeSteps[upcoming]?.L?'current':'')+'"></i>').join('')+'</span><span class="tinycount">'+(done===c.levels.length?ico('CircleCheck',17):'')+done+' / '+c.levels.length+'</span></div>','card theme'+i+(done===c.levels.length?' finished':''));
 }).join('')+'</div>';
}
function codeHtml(source,slot=''){
 const match=/"[^"]*"|\b(?:if|else|for|in|True|False|input|print|float|int|str|range|type)\b|\b\d+(?:\.\d+)?\b|@|___/g;
 let body='',i=0;
 for(const m of source.matchAll(match)){
  const s=m[0];body+=esc(source.slice(i,m.index));i=m.index+s.length;
  body+=s==='@'?slot:'<span class="'+(s.startsWith('"')?'str':/^\d/.test(s)?'num':['if','else','for','in','True','False'].includes(s)?'kw':s==='___'?'hole':'fun')+'">'+esc(s)+'</span>';
 }
 return body+esc(source.slice(i));
}
const codeBox=(code,slot='',cls='')=>'<pre class="source '+cls+'" tabindex="0" aria-label="Code Python"><code>'+codeHtml(code,slot)+'</code></pre>';
const err=v=>['NameError','SyntaxError','TypeError','ValueError','ZeroDivisionError','IndentationError'].includes(v);
const errText={NameError:'nom inconnu',TypeError:'types incompatibles',ValueError:'valeur non convertible',ZeroDivisionError:'division par zéro',SyntaxError:'écriture incorrecte',IndentationError:'décalage incorrect'};
function result(value,label='À l’écran',type='',achieved=false){
 const isErr=err(value);
 return '<div class="output '+(isErr?'error':achieved?'achieved':'')+'"><div class="outLabel">'+ico(isErr?'CircleAlert':achieved?'CircleCheck':'Play',16)+(isErr?'<span>Python s’arrête</span>':achieved?'Réussi !':label)+'</div> <samp>'+esc(value===''?'(texte vide)':value)+'</samp>'+(type||isErr?' <span class="tag">'+esc(isErr?errText[value]:type)+'</span>':'')+'</div>';
}
function focusAfter(selector){
 requestAnimationFrame(()=>{
 let el=$(selector);
 if(el && el.getBoundingClientRect().bottom>innerHeight-(innerWidth<711?100:24)) el.scrollIntoView({block:'end',behavior:motionOn()?'smooth':'instant'});
 });
}
let activity;
function assignmentExample(){
 return '<figure class="assignment"><div class="syntax">'+
  [['places','Nom'],['=','Reçoit'],['3','Valeur']].map(([value,label])=>'<div><code>'+value+'</code><span>'+label+'</span></div>').join('')+
  '</div><figcaption>On lit « places reçoit 3 ».</figcaption></figure>';
}
function annotationLabel(){
 return ico(state.annotationDone?'CircleCheck':'Sparkles',19)+'<span>Annoter une variable</span><small>'+(state.annotationDone?'Bonus réussi':'Facultatif')+'</small>';
}
const annotationLink=()=>link(annotationUrl,annotationLabel(),'annotationLink');
const chapterReturn=()=>lurl(next(0)??firstOf(0));
function begin(c,n){
 let info=chapters[c], L=n==='annotation'?info.annotation:info.levels[n];
 activity={c,n,L,chosen:-1,order:[],hint:false,bad:0};
 title(L.title);
 page.innerHTML='<section class="narrow theme'+c+'"><div class="lessonTop">'+art(c)+'<div class="lessonInfo"><div class="kicker">Chapitre 0'+(c+1)+'</div><h2>'+info.name+'</h2><span class="ep">'+chapterNames[c]+'</span></div></div>'+
 (L.optional?'<div class="optionalTop row spread"><span class="kicker">Défi facultatif</span>'+link(chapterReturn(),ico('Undo2',17)+'Retour au chapitre')+'</div>':
 '<div class="stepsLine'+(info.levels.length>3?' long':'')+'"><span class="kicker">Défi '+(n+1)+'<span class="stepWords"> sur </span><span class="stepSlash">/</span>'+info.levels.length+'</span>'+
 '<div class="steps" aria-label="Défis du chapitre">'+info.levels.map((lev,j)=>'<a aria-label="Défi '+(j+1)+' · '+esc(lev.title)+(state.done.includes(lev.id)?' · réussi':'')+'" '+(n===j?'aria-current="step"':'')+' class="'+(state.done.includes(lev.id)?'done':'')+'" href="#'+lurl(firstOf(c)+j)+'">'+(state.done.includes(lev.id)?ico('Check',18):j+1)+'</a>').join('')+'</div></div>')+
 '<div class="panel activity"><h1>'+L.title+'</h1>'+
 (L.id===18?'<p class="introDefinition">'+rich(L.tip)+'</p>'+assignmentExample()+'<p class="goal">'+rich(L.goal)+'</p>':
 '<p class="goal">'+rich(L.goal)+'</p><div class="tip">'+pic+'<p>'+rich(L.tip)+'</p></div>')+
 '<div id="work"></div><div id="feedback"></div></div>'+
 (c===0&&!L.optional?annotationLink():'')+
 '<div class="row spread below">'+link('parcours',ico('BookOpen',18)+'Parcours')+btn('open-memo',ico('NotepadText',18)+'Aide-mémoire','quiet')+'</div></section>';
 drawActivity();
}
// Mark a completed choice only. An unfinished sequence carries no verdict.
function drawActivity(placed=false){
 const {L,chosen,order,hint,bad}=activity,isOrder=L.mode==='order';
 const ready=isOrder?order.length===L.blocks.length:chosen>=0;
 const mismatch=isOrder&&ready?order.findIndex((v,i)=>v!==L.correct[i]):-1;
 const good=ready&&(isOrder?mismatch<0:chosen===L.correct);
 const tone=!ready?'':good?' right':' incorrect';
 const slot='<span class="slot'+(ready?tone:' waiting')+'">'+(chosen>=0?esc(L.blocks[chosen]):'...')+'</span>';
 let src='';
 if(!isOrder)src=codeBox(L.code,slot);
 else src='<div class="sortCode">'+L.blocks.map((_,i)=>{
   if(order[i]===undefined)return '<div class="emptyLine"><span>'+(i+1)+'</span> …</div>';
   const review=i===mismatch;
   return btn('remove-'+i,'<span>'+(i+1)+'</span><code>'+codeHtml(L.blocks[order[i]])+'</code>'+ico('X',16),
    'sortLine'+(review?' incorrect':good?' right':placed&&i===order.length-1?' placed':''),
    'aria-label="Retirer la ligne '+(i+1)+(review?' à revoir':'')+' · '+esc(L.blocks[order[i]])+'"');
 }).join('')+'</div>';
 if(L.optional&&good){
  activity.showType=true;
  src='<div id="annotationCode">'+src+'</div>'+
    btn('showAnnotation','<span>Afficher l’annotation</span><i aria-hidden="true"></i>','printSwitch typeSwitch','role="switch" aria-label="Afficher l’annotation de type" aria-controls="annotationCode" aria-checked="true"');
 }
 const caption=L.optional?'Choisis le type':isOrder?'Choisis les lignes dans l’ordre':L.mode==='slot'?'Choisis le bloc à insérer':'Choisis ce qui va s’afficher';
 $('#work').innerHTML=src+'<div class="row spread prompt"><strong>'+caption+'</strong>'+btn('hint',ico('Lightbulb',18)+(hint?'Masquer':'Indice'),'quiet hint','aria-controls="hintText" aria-expanded="'+hint+'"')+'</div>'+
 '<p id="hintText" class="hintPanel" '+(hint?'':'hidden')+'>'+rich(L.hint)+'</p>'+
 '<div class="choices '+(isOrder?'order':L.id===19?'names':'')+'">'+L.blocks.map((b,i)=>{
   const picked=chosen===i;
   return btn('pick-'+i,'<code>'+esc(b)+'</code>'+(picked?'<span class="pickMark">'+ico(good?'Check':'X',14)+'</span><span class="sr">'+(good?'Bonne réponse':'À revoir')+'</span>':''),
     'choice'+(picked?' picked'+tone:''),(order.includes(i)?'disabled ':'')+'aria-pressed="'+(picked||order.includes(i))+'"');
 }).join('')+'</div>';
 const fb=$('#feedback');
 fb.innerHTML='';
 if(!ready)return;
 let output=isOrder?L.results[order.join('')]:L.results[chosen];
 let why=L.reasons[isOrder?(good?0:1):chosen];
 if(isOrder&&!good&&activity.c===0){
   if(output==='8')why='Tu affiches bien ~8~, mais le programme remet ensuite le quai à ~7~. Inverse les deux lignes avec le signe ~=~ et affiche le quai à la fin.';
   if(output==='NameError')why='Au moment du ~print~, le nom ~quai~ n’existe pas encore. Place cet affichage après les deux autres lignes.';
 }
 if(L.optional){
   // A type mismatch is a hint for readers and type checkers. Execution succeeds.
   if(good&&!state.annotationDone){state.annotationDone=true;save()}
   const action=good?(next(0)===undefined?btn('chapter-end','Bilan du chapitre'):link(chapterReturn(),'Reprendre le chapitre','primary')):
    (bad>=2?btn('solve','Voir la solution','quiet'):'');
   fb.innerHTML=result(output,'En mémoire')+responseCard(good,good?'Défi facultatif réussi !':'Annotation à revoir',why)+
    (action?'<div class="row end flexwrap actions">'+action+'</div>':'');
   return;
 }
 const id=L.id,first=!state.done.includes(id),locked=!readySong();
 if(good&&first){
   state.done.push(id);save();points(true);
   const step=$('.steps a[aria-current]');
   step.innerHTML=ico('Check',18);
   step.setAttribute('class','done earned');
   step.setAttribute('aria-label','Défi '+(activity.n+1)+' · '+L.title+' · réussi');
 }
 let action=activity.n+1<chapters[activity.c].levels.length?link(lurl(firstOf(activity.c)+activity.n+1),'Défi suivant','primary'):btn('chapter-end','Bilan du chapitre');
 if(good&&(id===18||id===19))action=link(declarationUrl,ico('FlaskConical',17)+'Tester au labo','quiet')+action;
 if(good&&readySong()&&(locked||id===11))action=btn('listen',wave(18)+' Écouter le morceau','secondary')+action;
 if(!good)action=(isOrder?btn('again',ico('RotateCcw',17)+'Réessayer','secondary'):'')+(bad>=2?btn('solve','Voir la solution','quiet'):'');
 const verdict=good?(first?'Défi validé !':'Bien joué !'):isOrder?'Vérifie la ligne '+(mismatch+1):L.mode==='predict'?'Réponse à revoir':'Bloc à corriger';
 const prediction=L.mode==='predict'&&!good;
 const out=prediction?'<div class="compare"><div><span>Ton choix</span> <samp>'+esc(L.blocks[chosen])+'</samp></div> <div><span>Python affiche</span> <samp>'+esc(output)+'</samp></div></div>':result(output,id===18||id===19?'En mémoire':L.var?'Valeur et type':'À l’écran');
 fb.innerHTML=out+responseCard(good,verdict,why)+(action?'<div class="row end flexwrap actions">'+action+'</div>':'');
}
function attempt(i){
 let {order,L}=activity;
 if(L.mode==='order'){
  if(order.includes(i))return;
  order.push(i);
  if(order.length===L.blocks.length && order.join('')!==L.correct.join(''))activity.bad++;
 } else {
  activity.chosen=i;
  if(i!==L.correct)activity.bad++;
 }
 drawActivity(true);
 let el=$('[data-act="pick-'+i+'"]');
 if(!el.disabled)el.focus({preventScroll:true});else ($('#work .choice:not([disabled])')||$('#feedback a, #feedback button'))?.focus({preventScroll:true});
 if($('#feedback').textContent){
   const label=$('#feedback strong')?.textContent;
   const details=$('#feedback .feedback p')?.textContent;
   const parts=$$('#feedback .output, #feedback .compare > div').map(el=>el.textContent.trim());
   announce([label,...parts,details].filter(Boolean).join('. ').replaceAll('!.','!'));
   focusAfter('#feedback');
 }
}
function chapterEnd(){
 const c=activity.c,d=count(c),i=next(c)??next(),total=chapters[c].levels.length;
 dialog(d===total?'Chapitre terminé !':'Ton chapitre', '<div class="sceneEnd">'+art(c)+'<span>'+chapterNames[c]+'</span></div><p>'+d+' défi'+(d>1?'s':'')+' réussi'+(d>1?'s':'')+' sur '+total+'. '+(d===total?['Tu sais déclarer une variable, lui donner un nom et modifier sa valeur.','Tu sais distinguer un nombre d’un texte.','Tu sais quand additionner et quand coller.','Les deux prochains chapitres se jouent en bonus.','Tu sais quel chemin suit le programme.','Le mix est prêt. Tu sais lire et assembler une boucle.'][c]:'Tu peux revenir sur les défis de ton choix.')+'</p>'+
 (c===0?annotationLink():'')+
 (readySong()?song():'<p class="unlock">'+[0,1,2,3].reduce((n,i)=>n+count(i),0)+' / '+basics.length+' défis de base terminés. Valide les quatre premiers chapitres pour écouter le morceau caché.</p>')+'<div class="stack">'+(i!==undefined&&c!==3?link(lurl(i),d===total?'Continuer le parcours':'Finir le chapitre','primary'):'')+link('examen','Préparer un examen',c===3||i===undefined?'primary':'secondary')+link('parcours','Voir les chapitres','quiet')+'</div>');
}

let config=[1,0,0,1], preset=0;
const casts=['','int','float','str'],ops=['+','-','*','/'];
const experiments=[
 ['Le 32 bizarre',[1,0,0,1],'Transforme ~32~ en ~5~. Enlève les guillemets des deux côtés, un bloc à la fois.','5','int'],
 ['Le bon prix',[3,0,0,0],'Ajoute 2 € à un prix reçu en texte. Trouve la conversion qui donne ~5.5~.','5.5','float'],
 ['Le fou rire',[4,0,0,0],'Yuna veut lire ~haha~. Quel signe permet de répéter un texte deux fois ?','haha','str'],
 ['La virgule',[5,2,0,0],'Répare le prix ~"3,5"~ pour obtenir ~5.5~ en gardant la conversion ~float~.','5.5','float']
];
function labExplain(left,cast,op,right,val,type,before){

 if(val==='ValueError'){
  if(left.includes(','))return 'Python utilise un point décimal. Essaie ~"3.5"~ avec ~float~. La virgule française est partie en vacances.';
  if(left.includes('ha'))return 'Même avec beaucoup d’imagination, ~"ha"~ ne décrit aucun nombre. Choisis un texte qui contient des chiffres.';
  return 'Le texte ~"3.5"~ contient un point. ~int~ ne peut pas le lire directement. Essaie ~float~ pour garder la partie décimale.';
 }
 if(val==='ZeroDivisionError')return 'On ne peut pas diviser par zéro. Remplace le deuxième nombre par ~2~.';
 if(val==='TypeError'){
  if(op==='+')return 'Tu essaies d’ajouter un texte et un nombre. Pour additionner, utilise deux nombres. Pour coller, utilise deux textes. Compare ~3 + 2~ et ~"3" + "2"~.';
  if(op==='*')return 'Pour répéter un texte, l’autre valeur doit être un entier. Essaie ~"ha" * 2~. Pour multiplier deux nombres, enlève les guillemets.';
  return 'Pour une '+(op==='/'?'division':'soustraction')+', les deux valeurs doivent être des nombres. Retire les guillemets ou transforme le texte avec ~int~ ou ~float~.';
 }
 let first=cast?'~'+cast+'('+left+')~ donne ~'+before.replaceAll("'",'"')+'~. ':'';
 if(cast==='int'&&left==='3.5')first='Sur le nombre ~3.5~, ~int~ enlève la partie décimale. On obtient ~3~. ';
 if(type==='str'&&op==='+')return first+'Les deux valeurs sont du texte. Le signe ~+~ les colle sans espace. Les guillemets délimitent le texte dans le code et disparaissent à l’affichage.';
 if(type==='str')return first+'Le texte se répète autant de fois que l’indique l’entier.'+(val===''?' Zéro répétition donne un texte vide.':'');
 if(op==='/')return first+'La division ~/~ donne ici un ~float~, même lorsque le résultat tombe juste.';
 return first+'Avec deux nombres, ~'+op+'~ effectue une '+({'+':'addition','-':'soustraction','*':'multiplication'}[op])+'. '+(type==='float'?'Un des nombres est un ~float~, donc le résultat aussi.':'Les deux nombres et le résultat sont des entiers.');
}
const {parts:varParts,cases:varCases}=DATA.declarations;
const varTypes={int:'un entier',float:'un nombre décimal',str:'du texte',bool:'un booléen'};
let variable=[0,0,0],withPrint=false;
function explainVariable(name,op,value,kind){
 if(name==='2prix')return 'Un chiffre ne peut pas commencer le nom. Essaie ~prix_2~. Le chiffre est autorisé à la fin.';
 if(name==='mon prix')return 'Un espace sépare les mots. Pour les réunir, tu peux écrire ~mon_prix~. Essaie ici ~prix_2~.';
 if(name==='for')return '~for~ est un mot réservé aux boucles en Python. Il ne peut pas servir de nom de variable. Essaie ~quai~.';
 if(op==='==')return '~==~ compare deux valeurs. Cet essai commence sans variable. Python cherche donc ~'+name+'~ avant qu’elle existe. Pour la créer, choisis ~=~.';
 if(value==='Yuna')return 'Sans guillemets, Python cherche une variable appelée ~Yuna~. Pour enregistrer un prénom, utilise le texte ~"Yuna"~.';
 const detail=value==='"7.5"'?'Les guillemets font de ~"7.5"~ du texte, même si on lit des chiffres.':value==='7.5'?'Le point et l’absence de guillemets donnent un ~float~.':'~'+value+'~ représente '+varTypes[kind]+' (~'+kind+'~).';
 return detail+(withPrint?' ~print('+name+')~ affiche la valeur'+(kind==='str'?' sans les guillemets.':'.'):' L’affectation seule n’affiche rien.');
}
function variableLab(){
 title('Déclarer une variable');
 page.innerHTML='<section class="narrow theme0">'+scene(0,'Déclarer une variable','Compare 7.5 et "7.5", puis active print().')+
 '<div class="panel lab variableLab"><div class="labLive"><div id="labCode"></div><div id="quickOut"></div></div><div id="controls"></div>'+
 btn('showValue','', 'printSwitch','role="switch" aria-label="Afficher avec print()"')+
 '<div id="labResult"></div><div class="row spread below">'+btn('resetVar',ico('RotateCcw',17)+'Réinitialiser','quiet')+link('labo','Autres essais')+'</div></div>'+
 '<div class="row spread below">'+link(introUrl,ico('BookOpen',18)+'Le cours')+link(lurl(next(0)??firstOf(0)),next(0)===undefined?'Revoir le chapitre':'Continuer','primary')+'</div></section>';
 drawVariable();
}
function drawVariable(changed=-1){
 const selected=variable.map((index,k)=>varParts[k][index]);
 const [name,op,value]=selected;
 const [stored,kind,shown]=varCases[selected.join(' ')];
 const failed=err(stored);
 const token=(k,t)=>k===changed?'<span class="changed">'+t+'</span>':t;
 const line=selected.map((part,k)=>token(k,codeHtml(part))).join(' ');
 $('#labCode').innerHTML=codeBox('@',line+(withPrint?'\n'+token(3,codeHtml('print('+name+')')):''));
 $('#quickOut').innerHTML=failed?result(stored):result(stored,'En mémoire',kind)+' '+
  '<div class="consoleRead"><span>'+ico('Play',14)+' À l’écran</span> <samp>'+(withPrint?esc(shown):'Rien')+'</samp></div>';
 $('#quickOut').setAttribute('data-update',changed>=0?'yes':'no');
 $('#controls').innerHTML=['Nom','Signe','Valeur'].map((label,i)=>'<div class="group varGroup" role="group" aria-label="'+label+'"><div class="groupLabel">'+label+'</div><div class="chips">'+varParts[i].map((s,j)=>btn('part-'+i+'-'+j,esc(s),'chip','aria-pressed="'+(variable[i]===j)+'"')).join('')+'</div></div>').join('');
 const toggle=$('[data-act="showValue"]');
 toggle.innerHTML='<span>Afficher avec <code>print()</code></span><i aria-hidden="true"></i>';
 toggle.setAttribute('aria-checked',String(withPrint));
 const msg=explainVariable(name,op,value,kind);
 $('#labResult').innerHTML=failed?responseCard(false,'Pourquoi ça bloque',msg):
  '<section class="feedback simple"><strong>'+ico('CircleCheck',19)+'Variable créée</strong> <p>'+rich(msg)+'</p></section>';
}
function laboratory(){
 title('Le labo');
 page.innerHTML='<section class="narrow">'+scene(0,'Le labo Python','Change un bloc et observe le résultat tout de suite.')+link(declarationUrl,ico('FlaskConical',18)+'Déclarer une variable','pill varPilot')+'<div class="pills" id="presets"></div><div class="panel lab"><div class="labIntro">'+pic+'<p id="mission"></p></div><div class="labLive"><div id="labCode"></div><div id="quickOut"></div></div><div id="controls"></div><div id="labResult"></div><div class="row spread below">'+btn('resetLab',ico('RotateCcw',17)+'Repartir du début','quiet')+link('memo',ico('NotepadText',18)+'Mémo')+'</div></div></section>';
 drawLab();
}
function drawLab(changed=-1){
 $('#presets').innerHTML=experiments.map(([name],i)=>btn('preset-'+i,name,'pill','aria-pressed="'+(i===preset)+'"')).join('');
 let [l,f,o,r]=config, left=values[l],cast=casts[f],op=ops[o],right=rights[r];
 let [val,type,before]=lab[[left,cast,op,right].join('|')];
 let [,,goal,target,t]=experiments[preset],ok=val===target&&type===t&&(preset!==3||cast==='float');
 $('#mission').innerHTML=rich(goal);
 const token=(part,html)=>changed===part?'<span class="changed">'+html+'</span>':html;
 const operand=token(0,codeHtml(left));
 const expr=token(1,cast?codeHtml(cast)+'('+operand+')':operand)+' '+token(2,codeHtml(op))+' '+token(3,codeHtml(right));
 $('#labCode').innerHTML=codeBox('print(@)',expr);
 $('#controls').innerHTML=[['Valeur',values],['Conversion',['Aucune',...casts.slice(1)]],['Opération',ops],['Deuxième valeur',rights]].map(([label,choices],i)=>'<div class="group" role="group" aria-label="'+label+'"><div class="groupLabel">'+label+'</div><div class="chips">'+choices.map((s,j)=>btn('block-'+i+'-'+j,esc(s),'chip','aria-pressed="'+(config[i]===j)+'"')).join('')+'</div></div>').join('');
 $('#quickOut').innerHTML=result(val,'À l’écran',type,ok);
 $('#quickOut').setAttribute('data-update',changed>=0?'yes':'no');
 const explanation=labExplain(left,cast,op,right,val,type,before);
 $('#labResult').innerHTML=ok||err(val)?responseCard(ok,ok?'Objectif atteint !':'Pourquoi ça bloque',explanation):'<div class="feedback simple"><p>'+rich(explanation)+'</p></div>';
}
const offline=location.protocol==='file:'||typeof FILES!=='undefined';
const pdf=(file,name,full=false)=>'<a class="pdf'+(full?' fullPdf':'')+'" href="'+(typeof FILES==='undefined'?file:FILES[file])+'" download="'+file+'" '+
 (full?'title="Télécharger le PDF complet · Mémo, examen et corrigé (3 pages)" aria-label="Télécharger le PDF complet, mémo, examen et corrigé, 3 pages" ':'')+
 (offline?'':'target="_blank" rel="noopener"')+'>'+ico('Download',18)+name+'</a>';
const fullPdf=compact=>pdf('PythonFM-Impression.pdf',compact?'PDF complet':'Télécharger le PDF complet',true);
function memoBlock(i){
 const c=chapters[i];
 const base='<p>'+rich(c.memo)+'</p>'+codeBox(c.example)+'<p>'+rich(c.note)+'</p>';
 if(i!==0)return base+link(lurl(next(i)??firstOf(i)),'Travailler ce chapitre','secondary');
 return '<h3>Déclarer une variable</h3>'+assignmentExample()+base+
 '<p>'+rich('Pour le nom, choisis une lettre ou ~_~ au début. Les chiffres sont ensuite permis. ~prix_2~ fonctionne. ~2prix~, ~mon prix~ et les mots réservés comme ~for~ sont interdits. Python distingue ~quai~ et ~Quai~.')+'</p>'+
 '<p>'+rich('~=~ donne une valeur. ~==~ compare deux valeurs. Après ~quai = 8~, le test ~quai == 7~ donne ~False~.')+'</p>'+
 '<details class="annotations"><summary>Faut-il indiquer le type ? '+ico('ChevronDown',17)+'</summary>'+
 '<p>'+rich('Non. ~prix = 7.5~ suffit. Python reconnaît un ~float~. On peut ajouter une indication facultative, appelée annotation, avec ~prix: float = 7.5~. Elle ne convertit pas la valeur. Écrire seulement ~prix: float~ ne donne aucune valeur à ce nom.')+'</p></details>'+
 (params().join('/')===annotationUrl?'':annotationLink())+
 '<div class="row flexwrap memoActions">'+link(introUrl,'Revoir la déclaration','secondary')+link(declarationUrl,ico('FlaskConical',18)+'Tester au labo')+'</div>';

}
function memo(){
 title('Mémo');
 page.innerHTML='<section class="narrow">'+scene(1,'Ton mémo Python','Retrouve une règle, un exemple et le résultat.')+'<div class="papers fullPapers"><div class="paperHeading">'+ico('Printer',22)+'<div><strong>À imprimer</strong><p>Mémo, examen et corrigé · 3 pages</p></div></div>'+fullPdf(false)+'<div class="singlePages">'+pdf('PythonFM-Memo.pdf','Mémo')+pdf('PythonFM-Examen.pdf','Examen')+pdf('PythonFM-Corrige.pdf','Corrigé')+'</div></div>'+
 chapters.map((c,i)=>'<details class="fold"><summary>'+art(i)+'<span>'+c.name+(i===0?'<small>Déclarer une variable</small>':'')+'</span>'+ico('ChevronDown')+'</summary><div class="memoBody">'+memoBlock(i)+'</div></details>').join('')+
 '<details class="fold"><summary>'+ico('CircleAlert',28)+'<span>Traduire une erreur</span>'+ico('ChevronDown')+'</summary><div class="memoBody">'+[
 ['NameError','Le nom est inconnu. As-tu défini la variable avant de l’utiliser ? Vérifie les majuscules ou les guillemets autour du texte.'],
 ['TypeError','Les types ne conviennent pas à l’opération. Dans ~"5" + 2~, transforme le texte en entier avec ~int("5")~ pour additionner.'],
 ['ValueError','La conversion ne sait pas lire la valeur. Essaie ~float("3.5")~ à la place de ~float("3,5")~.'],
 ['SyntaxError','Vérifie les guillemets, les parenthèses et les deux-points après ~if~, ~else~ ou ~for~.'],
 ['IndentationError','Vérifie le décalage. Écris quatre espaces devant les instructions du bloc et aligne les lignes du même niveau.'],
 ['ZeroDivisionError','Regarde le nombre qui suit le signe ~/~. On ne peut pas diviser par zéro.']
 ].map(([name,desc])=>'<p><strong>'+name+'</strong><br>'+rich(desc)+'</p>').join('')+'</div></details><div class="below small muted center">Les résultats des blocs ont été calculés avec Python 3. Le labo utilise des choix guidés.</div></section>';
}

const letters='ABC', paperIds=[[0,6],[0,2],[1,1],[1,0],[1,2],[2,0],[2,2],[3,0],[3,1],[3,2]];
const shuffle=items=>{let a=[...items];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const numQuestions=c=>[1,3].includes(c)?3:2;
const question=item=>chapters[item.c].questions[item.i];
const errors=items=>items.filter(x=>x.answer!==question(x).correct);
const score=items=>(items.length-errors(items).length);
const grade=items=>Number((20*score(items)/items.length).toFixed(1)).toLocaleString('fr-FR');
function examHome(){
 title('Examen blanc');
 let sel=state.selection,s=state.session,old=state.last,n=sel.reduce((a,c)=>a+numQuestions(c),0);
 page.innerHTML='<section class="narrow">'+scene(5,'Examen blanc','Une question à la fois, sans chrono. Le corrigé arrive à la fin.')+''+
 (s?'<div class="resume row spread"><span><strong>En cours</strong><br>Question '+(s.at+1)+' sur '+s.items.length+'</span>'+btn('resume','Reprendre')+'</div>':'')+
 '<div class="panel setup"><div class="row spread"><h2>Choisis tes chapitres</h2>'+btn('toggleAll',sel.length===6?'Les bases':'Tout cocher','quiet')+'</div>'+
 '<div class="topics">'+chapters.map((c,i)=>btn('topic-'+i,ico(sel.includes(i)?'SquareCheck':'CircleDashed',21)+'<span>'+c.name+(i>=4?' <small>Bonus</small>':'')+'</span>','topic','aria-pressed="'+sel.includes(i)+'"')).join('')+'</div>'+
 '<div class="row spread flexwrap"><div class="muted">'+(n?n+' questions · '+n+' min environ':'Coche au moins un chapitre.')+'</div>'+btn('start',ico('Play',17,'currentColor')+'Commencer','primary',n?'':'disabled')+'</div></div>'+
 (old?'<div class="resume row spread past"><span><strong>Dernier résultat</strong>　'+score(old.items)+' / '+old.items.length+'</span>'+link('resultat','Voir le corrigé')+'</div>':'')+
 '<div class="paperCall">'+ico('Printer',25)+'<div><h3>Tu as la feuille papier ?</h3><p>Recopie tes dix réponses pour voir ton score et les explications.</p><div class="row flexwrap">'+btn('paper','Corriger ma feuille','secondary')+pdf('PythonFM-Examen.pdf','Examen PDF')+'</div></div></div></section>';
}
function chooseItems(topics,prev=[]){
 let items=[];
 for(let c of topics){
  let ids=shuffle(chapters[c].questions.map((_,i)=>i));
  let seen=prev.filter(x=>x.c===c).map(x=>x.i);
  ids.sort((a,b)=>Number(seen.includes(a))-Number(seen.includes(b)));
  // One declaration and one reading question for the variables topic.
  if(c===0)ids=[true,false].map(flag=>ids.find(i=>Boolean(chapters[0].questions[i].declaration)===flag));
  items.push(...ids.slice(0,numQuestions(c)).map(i=>({i,c})));
 }
 return shuffle(items);
}
let pending;
function startExam(mode,items,force=false){
 if(state.session&&!force){
  pending=[mode,items];
  dialog('Remplacer l’essai en cours ?','<p>Tu perdras les réponses de l’essai en cours. Tes défis réussis et ton dernier corrigé seront conservés.</p><div class="stack">'+btn('resume','Reprendre mon essai')+btn('replace','Lancer le nouvel essai','secondary')+'</div>');return;
 }
 state.session={mode,at:0,items:items.map(({c,i})=>({c,i,order:mode==='paper'?[0,1,2]:shuffle([0,1,2]),answer:null}))};
 save();go('test');
}
function newPaper(legacy=false){
 const items=paperIds.map(([c,i],pos)=>({c,i:legacy&&pos===0?0:i}));
 if(state.session?.mode==='paper'&&state.session.items[0].i===items[0].i){go('test');return}
 startExam('paper',items)
}
const progressBar=(i,n,delta)=>'<div class="track large"><i style="width:'+100*i/n+'%;--start:'+((i-delta)/i)+'"></i></div>';
function test(delta=0){
 let s=state.session;if(!s){go('examen',true);return}
 let {at,items,mode}=s,item=items[at],q=question(item),n=items.length;
 title(mode==='paper'?'Ma feuille':'Question '+(at+1));
 if(mode==='paper'){
 let filled=items.filter(x=>x.answer!==null).length;
 page.innerHTML='<section class="narrow">'+scene(4,'Corriger ma feuille','Reporte la lettre entourée pour chaque numéro du sujet papier.')+'<div class="panel"><div class="answers">'+items.map((item,i)=>'<div class="answerRow" role="group" aria-label="Question '+(i+1)+'"><b>'+(i+1)+'</b>'+item.order.map((o,j)=>btn('mark-'+i+'-'+o,letters[j],'chip','aria-pressed="'+(item.answer===o)+'" aria-label="Question '+(i+1)+', réponse '+letters[j]+'"')).join('')+'</div>').join('')+'</div><div class="row spread flexwrap below"><div class="muted">'+filled+' / '+items.length+' réponses</div>'+btn('finish','Voir mon score','primary',filled===items.length?'':'disabled')+'</div></div><div class="below">'+link('examen','Retour à l’examen')+'</div></section>';return;
 }
 page.innerHTML='<section class="narrow"><div class="row spread examLine"><strong>'+flower(20)+' Question '+(at+1)+' sur '+n+'</strong>'+link('examen',ico('CirclePause',18)+'Pause')+'</div>'+progressBar(at+1,n,delta)+
 '<div class="panel question"><h1>'+esc(q.prompt)+'</h1>'+codeBox(q.code)+'<div class="options">'+item.order.map((o,j)=>btn('option-'+o,'<span>'+letters[j]+'</span><code>'+esc(q.options[o])+'</code>','option','aria-pressed="'+(item.answer===o)+'"')).join('')+'</div><div class="row spread actions">'+btn('prev','Précédente','quiet',at===0?'disabled':'')+btn(at===n-1?'finish':'next',at===n-1?'Voir mon score':'Suivante','primary',item.answer===null?'disabled':'')+'</div></div><p class="center muted small below">'+(memory?'Tu peux faire une pause. Tes réponses restent sur cet appareil.':'Garde cet onglet ouvert pour conserver tes réponses.')+'</p></section>';
}
function finish(){
 const s=state.session;
 if(!s||s.items.some(x=>x.answer===null))return;
 state.last=s;state.session=null;save();go('resultat');
}
function results(){
 if(!state.last){go('examen',true);return}
 const {items,mode}=state.last, missed=errors(items), count=missed.length, correct=score(items);
 title('Ton corrigé');
 let text=correct===items.length?'Sans faute !':correct>=items.length*0.7?'Bien joué !':correct===0?'On reprend ensemble ?':'Chaque essai compte';
 page.innerHTML='<section class="narrow"><div class="panel score">'+art(5)+'<div class="row scoreRow"><div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="100 100" stroke-dashoffset="'+100*count/items.length+'"/></svg><div>'+correct+'<span> / '+items.length+'</span></div></div><div><h1>'+text+'</h1><p><strong>'+count+' erreur'+(count!==1?'s':'')+'</strong> · '+grade(items)+' / 20</p></div><img class="bonusPic" src="orelsan.webp" alt="Orelsan en haori, pouce levé."></div>'+
 '<div class="row center flexwrap">'+(count?btn('retry','Refaire '+(count===1?'mon erreur':'mes erreurs')):'')+btn('more','Nouvelles questions',count?'secondary':'primary')+'</div></div>'+
 '<div class="row spread below"><h2>Ton corrigé</h2>'+link('examen','Nouvel examen')+'</div>'+
 '<p class="muted">'+(count?'Tes erreurs sont ouvertes. Touche les autres questions pour lire le détail.':'Tu peux relire chaque explication, même avec un score parfait.')+'</p>'+
 items.map((item,i)=>{
 const q=question(item),ok=q.correct===item.answer,letter=x=>letters[item.order.indexOf(x)];
 return '<details class="fold review '+(ok?'good':'wrong')+'" style="--rank:'+Math.min(5,i)+'" '+(ok?'':'open')+'><summary>'+ico(ok?'CircleCheck':'CircleAlert',22)+'<span>'+(i+1)+'. '+chapters[item.c].name+'</span><span class="status">'+(ok?'Juste':'À revoir')+'</span>'+ico('ChevronDown',19)+'</summary><div class="memoBody"><strong>'+esc(q.prompt)+'</strong>'+codeBox(q.code)+'<p class="answerText">Ta réponse　<code>'+letter(item.answer)+' · '+esc(q.options[item.answer])+'</code></p>'+(ok?'':'<p class="answerText">Bonne réponse　<code>'+letter(q.correct)+' · '+esc(q.options[q.correct])+'</code></p>')+'<p>'+rich(q.why)+'</p>'+link(q.declaration?introUrl:lurl(next(item.c)??firstOf(item.c)),ico('BookOpen',18)+(q.declaration?'Revoir la déclaration':'Revoir ce chapitre'))+'</div></details>';
 }).join('')+'</section>';
}
function go(hash,replace=false){
 if(location.hash==='#'+hash)render();
 else if(replace){history.replaceState(null,'','#'+hash);render()}
 else location.hash=hash;
}
let lastScreen='';
function render(delta=0){
 if(typeof delta!=='number')delta=0;
 if(modal.open)modal.close();
 const [route,c,n]=params();
 topbar(['test','resultat','papier'].includes(route)?'examen':nav.find(a=>a[0]===route)?route:'parcours');
 if(route==='defi'&&c==='1'&&n==='annotation')begin(0,n);
 else if(route==='defi'&&/^[1-6]$/.test(c)&&/^[1-9]$/.test(n)&&chapters[+c-1]?.levels[+n-1])begin(+c-1,+n-1);
 else if(route==='labo'&&c==='variables')variableLab();
 else if(route==='labo')laboratory();
 else if(route==='memo')memo();
 else if(route==='examen')examHome();
 else if(route==='test')test(delta);
 else if(route==='resultat')results();
 else if(route==='papier'){examHome();newPaper(c!=='2')}
 else home();
 // Only a new screen moves. Choosing an answer keeps the page and nav steady.
 const screen=params().join('/');
 const [,oldChapter,oldStep]=lastScreen.split('/');
 let enter='page';
 if(route==='defi'&&c===oldChapter&&oldStep)enter=(+n<+oldStep?'back':'next');
 if(delta)enter=delta<0?'back':'next';
 if(route==='resultat')enter='results';
 page.firstElementChild?.setAttribute('data-enter',enter);
 lastScreen=screen;
 window.scrollTo(0,0);page.focus({preventScroll:true});
}
function refocus(act){$('[data-act="'+act+'"]')?.focus({preventScroll:true})}
document.addEventListener('click',e=>{
 let linkNode=e.target.closest('a');
 if(linkNode&&linkNode.getAttribute('href')==='#main'){e.preventDefault();page.focus();return}
 if(linkNode&&modal.open)modal.close();
 if(linkNode&&linkNode.getAttribute('href')===location.hash){e.preventDefault();render();return}
 let button=e.target.closest('[data-act]');if(!button||button.disabled)return;
 let raw=button.dataset.act,[a,x,y]=raw.split('-'),i=+x,j=+y,s=state.session;
 if(a==='points')progress();
 else if(a==='listen'&&readySong())dialog('Piste débloquée',song()+'<p>Yuna retourne la cassette. La face B porte enfin un titre.</p>'+btn('close','Fermer','secondary'));
 else if(a==='close')modal.close();
 else if(a==='clear')dialog('Effacer ta progression ?','<p>Tes défis réussis, ton examen en cours et ton dernier corrigé seront effacés de cet appareil.</p><div class="stack">'+btn('close','Garder mes résultats')+btn('wipe','Tout effacer','quiet danger')+'</div>');
 else if(a==='motion'&&!systemMotion?.matches){
  state.motion=!motionOn();applyMotion();save();
  button.setAttribute('aria-checked',String(motionOn()));
  button.innerHTML='<i aria-hidden="true"></i>'+(motionOn()?'Activées':'Désactivées');
 }
 else if(a==='wipe'){state={motion:state.motion,previousUnlock:false,done:[],selection:[0,1,2,3],session:null,last:null,best:null};save(true);go('parcours')}
 else if(a==='showAnnotation'){
  const {L}=activity;
  activity.showType=!activity.showType;
  const source=activity.showType?L.code.replace('@',L.blocks[L.correct]):L.plain;
  $('#annotationCode').innerHTML=codeBox(source,'','typeVariant');
  button.setAttribute('aria-checked',String(activity.showType));
  announce(source+'. En mémoire, 7.5 de type float.');
 }
 else if(a==='pick')attempt(i);
 else if(a==='remove'){activity.order.splice(i,1);drawActivity();$('#work .choice:not([disabled])')?.focus({preventScroll:true})}
 else if(a==='hint'){
  activity.hint=!activity.hint;
  button.setAttribute('aria-expanded',String(activity.hint));
  button.innerHTML=ico('Lightbulb',18)+(activity.hint?'Masquer':'Indice');
  $('#hintText').hidden=!activity.hint;
  if(activity.hint)focusAfter('#hintText');
 }
 else if(a==='solve'){let {L}=activity;dialog('Une piste pour réussir',codeBox(L.mode==='order'?L.correct.map(k=>L.blocks[k]).join('\n'):L.mode==='slot'?L.code.replace('@',L.blocks[L.correct]):L.code)+'<p>'+rich(L.reasons[L.mode==='order'?0:L.correct])+'</p>'+btn('close','À moi de jouer'))}
 else if(a==='again'){activity.order=[];drawActivity()}
 else if(a==='chapter')chapterEnd();
 else if(raw==='open-memo')dialog(chapters[activity.c].name,memoBlock(activity.c));
 else if(a==='part'||a==='showValue'||a==='resetVar'){
  if(a==='part')variable[i]=j;
  else if(a==='showValue')withPrint=!withPrint;
  else{variable=[0,0,0];withPrint=false}
  drawVariable(a==='part'?i:a==='showValue'?3:-1);refocus(raw);
  announce($('#labCode').textContent+'. '+$('#quickOut').textContent+'. '+$('#labResult').textContent)
 }
 else if(a==='preset'||a==='resetLab'||a==='block'){
  if(a==='block')config[i]=j;
  else{if(a==='preset')preset=i;config=[...experiments[preset][1]]}
  drawLab(a==='block'?i:-1);refocus(raw);announce($('#quickOut').textContent+' '+$('#labResult').textContent)
 }
 else if(a==='topic'||a==='toggleAll'){
  let sel=state.selection;
  state.selection=a==='toggleAll'?(sel.length===6?[0,1,2,3]:[0,1,2,3,4,5]):sel.includes(i)?sel.filter(k=>k!==i):sel.concat(i);
  save();examHome();refocus(raw)
 }
 else if(a==='start'&&state.selection.length)startExam('exam',chooseItems(state.selection,state.last?.items));
 else if(a==='paper')newPaper();
 else if(a==='resume'){modal.close();go('test')}
 else if(a==='replace'){modal.close();startExam(...pending,true)}
 else if(a==='option'&&s){
  s.items[s.at].answer=i;save();
  for(const opt of $$('.option'))opt.setAttribute('aria-pressed',String(opt===button));
  const nextButton=$('.question .primary');nextButton.disabled=false;
 }
 else if(a==='mark'&&s){
  s.items[i].answer=j;save();
  for(const chip of $$('[data-act^="mark-'+i+'-"]'))chip.setAttribute('aria-pressed',String(chip===button));
  const filled=s.items.filter(x=>x.answer!==null).length;
  $('.answers + .row .muted').textContent=filled+' / '+s.items.length+' réponses';
  $('[data-act="finish"]').disabled=filled!==s.items.length;
 }
 else if(a==='prev'&&s&&s.at>0){s.at--;save();render(-1)}
 else if(a==='next'&&s&&s.items[s.at].answer!==null&&s.at+1<s.items.length){s.at++;save();render(1)}
 else if(a==='finish')finish();
 else if(a==='retry')startExam('retry',errors(state.last.items));
 else if(a==='more'){let previous=state.last.items, pool=errors(previous);startExam('exam',chooseItems([...new Set((pool.length?pool:previous).map(x=>x.c))],previous))}
});
modal.addEventListener('close',()=>modal.querySelectorAll('audio').forEach(audio=>audio.pause()));
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
window.addEventListener('hashchange',render);
function syncProgress(){
 const other=readProgress();
 if(!other)return;
 const changed=state.done.join(',')!==other.done.join(',');
 state.done=other.done;
 if(typeof other.previousUnlock==='boolean')state.previousUnlock=other.previousUnlock;
 if(state.annotationDone!==Boolean(other.annotationDone)){
  state.annotationDone=Boolean(other.annotationDone);
  const entry=$('.annotationLink');
  if(entry)entry.innerHTML=annotationLabel();
 }
 if(!changed)return;
 points();
 const route=params()[0];
 if(!route||route==='parcours')home();
 if(route==='defi'&&activity){
  $$('.steps a').forEach((a,i)=>{
   const lev=chapters[activity.c].levels[i];
   const done=state.done.includes(lev.id);
   a.setAttribute('class',done?'done':'');
   a.innerHTML=done?ico('Check',18):String(i+1);
   a.setAttribute('aria-label','Défi '+(i+1)+' · '+lev.title+(done?' · réussi':''));
  });
 }
}
window.addEventListener('storage',e=>{if(e.key===storageKey)syncProgress()});
window.addEventListener('pageshow',e=>{if(e.persisted){syncProgress();render()}});
render();
