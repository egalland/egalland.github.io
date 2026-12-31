'use strict';
(()=>{
const data=window.FOLIO_DATA, icons=window.FOLIO_ICONS,$=x=>document.getElementById(x);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ico=(k,cl='')=>'<svg width="20" height="20" class="i '+cl+'" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">'+(icons[k]||icons.Folder)+'</svg>';
const btn=(action,icon,label,cl='btn',tail='',attrs='')=>'<button type="button" class="'+cl+'" data-act="'+action+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+attrs+'>'+ico(icon)+(cl.includes('btn')?'<span>'+esc(label)+'</span>':'')+tail+'</button>';
const opt=(values,sel)=>values.map(v=>{let [val,txt]=Array.isArray(v)?v:[v,v];return '<option value="'+esc(val)+'" '+(String(val)===String(sel)?'selected':'')+'>'+esc(txt)+'</option>'}).join('')
const safeURL=x=>{try{const u=new URL(x);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}}
const link=(url,icon,label,cl='btn')=>safeURL(url)?'<a class="'+cl+'" target="_blank" rel="noopener noreferrer" href="'+esc(safeURL(url))+'">'+ico(icon)+esc(label)+'</a>':''
const fmt=n=>n==null?'n.d.':n.toLocaleString('fr-FR'), dur=(v,short=false)=>{if(v==null)return 'n.d.';if(v<60)return Math.round(v)+' s';let n=Math.round(v/60);return n<60?n+' min':Math.floor(n/60)+(short?'h':' h ')+String(n%60).padStart(2,'0')}
const date=x=>x?new Date(x.slice(0,10)+'T12:00:00Z').toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'}):'n.d.';
const norm=x=>String(x??'').toLocaleLowerCase('fr-FR').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/œ/g,'oe').replace(/[^a-z0-9]+/g,' ').trim()
const labels={A:'Forte',B:'Ciblée',C:'Faible'},statusNames={no:'Absent',yes:'Présent',self:'Site actuel'},places=['Sélection','Atelier','Collection','Calendrier','Absent'],choices=['À étudier','À préparer','Regrouper','Conserver','Écarter'],orders={recent:'Plus récents',alpha:'Nom de A à Z',rank:'Pertinence',code:'Lignes de code',time:'Temps de séance',ai:'Temps IA',git:'Ajouts Git',old:'Plus anciens',editor:'Recommandés'}
const defaultFilters=()=>({rank:'',cat:'',tags:'',act:'',place:'',acc:'',choice:'',source:'',min:'',hours:''})
const view={page:'projects',scope:'all',q:'',order:'recent',filters:defaultFilters(),cap:24,chart:'time'}
const getJSON=(k,alt)=>{try{return JSON.parse(localStorage.getItem('eg-folio-demo-v1:'+k))??alt}catch{return alt}}
let prefs=getJSON('prefs',{}),custom=getJSON('projects',[]),mode=getJSON('layout','grid'),dark=getJSON('night',false),lastFocus=null,toastTimer,dialogId=null,menuOwner=null,restoreOpen=null
function save(k,v){try{localStorage.setItem('eg-folio-demo-v1:'+k,JSON.stringify(v));return true}catch{notice('Impossible d’enregistrer sur cet appareil.');return false}}
function notice(s){clearTimeout(toastTimer);let el=$('dialog').open?$('dialogMsg'):$('toast');if(!el)el=$('toast');el.textContent=s;el.classList.add('show');toastTimer=setTimeout(()=>el.classList.remove('show'),2750)}
const rows=()=>[...custom,...data.rows],find=k=>rows().find(p=>p.k===k),pref=p=>prefs[p.k]||{},selected=p=>!!pref(p).star,placement=p=>pref(p).place||p.place,decision=p=>pref(p).choice||choices[0],state=p=>placement(p)==='Absent'?'no':placement(p)==='Site lui-même'?'self':'yes',potential=p=>state(p)==='no'&&p.rank==='A'
const series=a=>({all:a,top:a.filter(potential),yes:a.filter(p=>state(p)==='yes'),no:a.filter(p=>state(p)==='no')})
const baseRows=()=>rows().filter(p=>view.page!=='selection'||selected(p))
const measure=(p,k)=>({time:p.t?.span,code:p.n,ai:p.t?.ai,git:p.git?.ins})[k]
const compare=(a,b)=>a.name.localeCompare(b.name,'fr',{sensitivity:'base',numeric:true})
const orderBy=o=>(a,b)=>{
 const t1=a.t?.last||'',t2=b.t?.last||''
 if(o==='alpha')return compare(a,b)
 if(o==='recent'||o==='old')return ((o==='recent'?1:-1)*t2.localeCompare(t1))||a.order-b.order
 if(o==='editor')return a.id-b.id
 if(o==='rank')return a.rank.localeCompare(b.rank)||Number(potential(b))-Number(potential(a))||a.id-b.id
 return (measure(b,o)??-1)-(measure(a,o)??-1)||compare(a,b)
}
const tagNames=['Dev','3D'], bothTags=tagNames.join(' + '), noTags='Sans tag'
const cleanTags=tags=>tagNames.filter(t=>Array.isArray(tags)&&tags.includes(t))
const tagsOf=p=>p?cleanTags(pref(p).tags??p.tags):[]
const onlyTag=t=>t+' uniquement'
const tagOptions=[...tagNames,bothTags,...tagNames.map(onlyTag),noTags]
function matchesTags(tags,value){
 if(!value)return true
 if(value===noTags)return !tags.length
 if(value===bothTags)return tags.length===tagNames.length
 return tags.includes(value)||(tags.length===1&&value===onlyTag(tags[0]))
}
const activeTags=()=>tagNames.filter(t=>[t,onlyTag(t),bothTags].includes(view.filters.tags))
const tagClass=t=>t==='Dev'?'tag-dev':'tag-3d'
const tagTitle=t=>ico(t==='Dev'?'CodeXml':'Box')+t
function tagBadges(p){
 const tags=tagsOf(p)
 return tags.length?'<span class="project-tags">'+tags.map(t=>'<span class="tag '+tagClass(t)+'">'+tagTitle(t)+'</span>').join('')+'</span>':''
}
function tagFields(p){
 const tags=tagsOf(p)
 return '<div class="tag-fields wide" role="group" aria-label="Tags du projet"><span>Tags</span>'+tagNames.map(t=>
  '<label class="tag-choice '+tagClass(t)+'"><input class="sr" type="checkbox" name="tags" value="'+t+'" '+(tags.includes(t)?'checked':'')+'><span>'+tagTitle(t)+ico('Check','on')+ico('Plus','off')+'</span></label>'
 ).join('')+'<span class="tag-saved" role="status"></span></div>'
}
function tagFilters(){
 const selected=activeTags()
 return '<div class="tag-filters" role="group" aria-label="Filtrer par tags">'+tagNames.map(t=>{
  const active=selected.includes(t)
  const label=active?'Retirer le filtre '+t:selected.length?'Afficher les projets Dev + 3D':'Filtrer par '+t
  return '<button type="button" class="'+tagClass(t)+'" data-tag="'+t+'" aria-pressed="'+active+'" title="'+label+'">'+tagTitle(t)+'</button>'
 }).join('')+'</div>'
}
function toggleTag(t){
 const selected=activeTags()
 const next=selected.includes(t)?selected.filter(name=>name!==t):cleanTags([...selected,t])
 view.filters.tags=next.join(' + ')
 view.cap=24
 renderBar();renderResults()
 $('bar').querySelector('[data-tag="'+t+'"]')?.focus({preventScroll:true})
}
const sourceOf=p=>p.n!=null?'code':p.excerpt?'fragment':'none'
const results=(filters=view.filters)=>series(baseRows())[view.scope].filter(p=>{
 const q=norm(view.q),x=filters
 const tags=tagsOf(p)
 if(!matchesTags(tags,x.tags))return false
 if(q&&!norm([p.name,p.cat,p.via,p.reason,p.act,p.where,placement(p),p.level,p.note,pref(p).note,...tags].join(' ')).includes(q))return false
 return (!x.rank||(x.rank==='other'?p.rank!=='A':p.rank===x.rank))&&(!x.cat||p.cat===x.cat)&&(!x.act||p.act===x.act)&&(!x.place||placement(p)===x.place)&&(!x.acc||x.acc===p.acc)&&(!x.choice||x.choice===decision(p))&&(!x.source||x.source===sourceOf(p))&&(!x.min||p.n!=null&&p.n>=+x.min)&&(!x.hours||p.t&&p.t.span>=+x.hours*3600)
}).sort(orderBy(view.order))
function reset(all=true){view.q='';view.cap=24;view.filters=defaultFilters();if(all)view.scope='all'}
function setPref(p,changes){prefs[p.k]={...pref(p),...changes};return save('prefs',prefs)}
const badge=p=>'<span class="badge '+p.rank+'" title="Pertinence '+labels[p.rank].toLowerCase()+'"><span class="bars"><b></b><b></b><b></b></span>'+labels[p.rank]+'</span>'
const mark=p=>btn('mark','Bookmark',selected(p)?'Retirer '+p.name+' de la sélection':'Ajouter '+p.name+' à la sélection','mark '+(selected(p)?'saved':''),'','data-key="'+p.k+'" aria-pressed="'+selected(p)+'"')
const status=p=>'<span class="status '+(state(p)==='yes'?'y':state(p))+'" title="Portfolio · '+esc(placement(p))+'">'+statusNames[state(p)]+'</span>'
const lines=p=>p.excerpt?fmt(p.excerpt)+'*':fmt(p.n)
const palettes=[['#312e78','#9b77f0','#462eac'],['#08424e','#16b890','#11616e'],['#204b86','#37ade6','#122859'],['#7c293e','#ff9860','#bb3c58'],['#4e216f','#eb62a2','#56196a'],['#333e66','#7196b4','#0c1a39'],['#604518','#f6af4e','#914238'],['#173e37','#74bc76','#0f6970']]
const repeat=(n,cb)=>Array.from({length:n},(_,i)=>cb(i)).join('')
function customArt(p){
 const key=p.art,x='g'+p.id
 const svg=shapes=>'<svg class="poster" viewBox="0 0 640 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="'+x+'a" x2="0.8" y2="1"><stop stop-color="#ffce76"/><stop offset="1" stop-color="#ff591d"/></linearGradient><radialGradient id="'+x+'b"><stop stop-color="#986afa"/><stop offset="1" stop-color="#22184f"/></radialGradient><pattern id="'+x+'c" patternUnits="userSpaceOnUse" width="32" height="32"><path d="M32 0H0V32" fill="none" stroke="#fff" opacity=".14"/></pattern></defs>'+shapes+'</svg>'
 const url=k=>'url(#'+x+k+')'
 if(key==='theater')return svg('<rect width="640" height="340" fill="'+url('b')+'"/><path d="M0 0L175 53V235L0 340M640 0L465 53V235L640 340" fill="#180d45" opacity=".56"/>'+repeat(5,i=>'<path d="M'+i*26+' 0V232M'+(640-i*26)+' 0V232" stroke="#b795ff" stroke-width="2" opacity=".19"/>')+'<rect x="139" y="46" width="362" height="179" fill="#21153f" rx="8"/><rect x="147" y="54" width="346" height="160" fill="#baa4ff" rx="3"/><circle cx="320" cy="134" r="44" fill="#f3e7ff"/><path d="M309 111L343 134 309 156Z" fill="#7548d3"/>'+repeat(4,i=>repeat(13,j=>'<rect x="'+(j*(54+6*i)-36-20*i)+'" y="'+(218+i*31)+'" width="'+(47+i*6)+'" height="59" rx="18" fill="'+['#7631a3','#562394','#331558','#1e0f43'][i]+'" stroke="#b267f4" stroke-width="2"/>')))
 if(key==='stack'||key==='cubes')return svg('<rect width="640" height="340" fill="'+(key==='stack'?'#191d2d':'#401c59')+'"/><g transform="translate(320 175) scale(1 .52) rotate(45)"><rect x="-600" y="-600" width="1200" height="1200" fill="'+url('c')+'"/></g>'+repeat(3,j=>'<g transform="translate(322 '+(206-j*63)+')"><path d="M-155 0V19L0 101 155 19V0L0 82Z" fill="#c64d17"/><path d="M-155 0V19L0 101V82Z" fill="#ef7525"/><path d="M-155 0 L0 -82 155 0 0 82Z" fill="'+url('a')+'" stroke="#ffb452" stroke-width="2"/>'+repeat(14,i=>'<path d="M'+(-145+i*10)+' '+(5.3*i-5.3*15)+'l155 82" stroke="#b9460c" stroke-opacity=".22" stroke-width="1"/>')+'</g>'))
 if(key==='wire'||key==='prism'||key==='solar'||key==='stars')return svg('<rect width="640" height="340" fill="'+(key==='wire'?'#142239':'#131430')+'"/>'+repeat(142,i=>'<circle cx="'+((i*i*77.1+32)%640)+'" cy="'+(i*67%340)+'" r="'+(i%7===1?1.5:.65)+'" fill="white" opacity=".5"/>')+'<g transform="translate(320 172) rotate(-23)">'+repeat(42,i=>'<ellipse rx="'+(82+i*1.25)+'" ry="'+(126-2*i)+'" transform="rotate('+(i*(key==='solar'?1.5:3.3))+')" fill="none" stroke="hsl('+((p.id*12+i*2)%360)+' 85% 70%)" stroke-width="1.7"/>')+'</g>')
 if(key==='terminal')return svg('<rect width="640" height="340" fill="#121d35"/><rect width="640" height="340" fill="'+url('c')+'"/>'+repeat(5,j=>'<path d="M-12 308 '+repeat(22,i=>'L'+(i*33)+' '+(258+Math.sin(i*.68+j*.2)*53+Math.cos(i*2.85+j*.3)*18-i*8+j*9))+'" fill="none" stroke="hsl('+(172+j*15)+' 84% 61%)" stroke-width="'+(7-j)+'" opacity="'+(1-.17*j)+'"/>'))
 return '<svg class="print" viewBox="0 0 640 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+repeat(24,j=>'<path d="M-20 '+(100+j*12)+' Q 165 '+(300+Math.sin(p.id)*130)+' 320 '+(100+j*10)+' T720 '+(35+j*6)+'" stroke="white" fill="none" stroke-width="1.1" opacity=".22"/>')+'</svg><div class="emblem">'+ico(p.symbol)+'</div>'
}
function cover(p,withTags=false){
 const tones=palettes[((p.id*7+Math.floor(p.id/4))%palettes.length+palettes.length)%palettes.length]
 return '<div class="cover k'+p.k+' '+p.art+'" aria-hidden="true" style="--tone1:'+tones[0]+';--tone2:'+tones[1]+';--tone3:'+tones[2]+'"><div class="paint">'+(p.imgs?.length?p.imgs.map(src=>'<img alt="" loading="lazy" decoding="async" src="'+esc(src)+'">').join(''):customArt(p))+'</div>'+(withTags?tagBadges(p):'')+'</div>'
}

function renderNav(){
 const n=rows().filter(selected).length
 $('nav').innerHTML=[['projects','LayoutGrid','Projets'],['selection','Bookmark','Ma sélection'],['stats','ChartNoAxesColumn','Statistiques']].map(([id,k,l])=>'<button class="nav '+(view.page===id?'active':'')+'" data-go="'+id+'" '+(view.page===id?'aria-current="page"':'')+'>'+ico(k)+l+(id==='selection'&&n?'<span class="count">'+n+'</span>':'')+'</button>').join('')
 $('account').innerHTML=link(data.url,'Globe','Mon portfolio','hlink')+btn('theme',dark?'Sun':'Moon',dark?'Thème clair':'Thème sombre','tool')+'<button class="avatar" data-act="about" aria-label="À propos de cet inventaire">'+esc(data.initials)+'</button>'
}
function navigate(page,scope='all'){
 closeMenu();closeDialog();view.page=page;reset();view.scope=scope
 render();window.scrollTo(0,0)
}
const down='<span class="chev">'+ico('ChevronDown')+'</span>'
function render(){
 document.documentElement.classList.toggle('dark',dark);renderNav()
 const stat=view.page==='stats',sel=view.page==='selection'
 let title=stat?'Statistiques':sel?'Ma sélection':'Mes projets'
 document.title='Folio · '+title
 $('heading').innerHTML='<div><h1>'+title+'</h1><p class="intro">'+(stat?'Activité et répartition de tes projets':sel?'Tes favoris sur cet appareil':'Inventaire du '+date(data.date))+'</p></div><div class="row">'+btn('export','Download','Exporter','btn',down,'aria-expanded="false"')+(stat?btn('method','Info','Méthode'):sel?btn('browse','LayoutGrid','Tous les projets','btn primary'):btn('add','Plus','Ajouter un projet','btn primary'))+'</div>'
 $('workspace').hidden=stat;$('stats').hidden=!stat
 $('footer').innerHTML='<span>Folio · '+esc(data.name)+' · '+date(data.date)+'</span><button data-act="method">'+ico('Info')+' Comprendre les chiffres</button>'
 if(stat){renderStats();return}
 renderScopes();renderBar();renderResults()
}
function renderScopes(){
 let counters=series(baseRows())
 let el=$('scopes');el.innerHTML=[['all','','Tous'],['top','Sparkles','Fort potentiel'],['yes','CircleCheck','Au portfolio'],['no','CircleDashed','Absents']].map(([k,icon,name])=>'<button class="tab '+(view.scope===k?'active':'')+'" aria-pressed="'+(view.scope===k)+'" data-scope="'+k+'">'+(icon?ico(icon,k==='top'?'fav':k==='yes'?'ok':''):'')+name+'<span class="count">'+counters[k].length+'</span></button>').join('')
}
function renderBar(){
 let n=Object.values(view.filters).filter(Boolean).length
 $('bar').innerHTML='<label class="search">'+ico('Search')+'<input id="q" type="search" value="'+esc(view.q)+'" aria-label="Rechercher un projet" placeholder="Rechercher un projet…" autocomplete="off">'+btn('clear','X','Effacer la recherche','tool','',view.q?'':'hidden')+'<kbd '+(view.q?'hidden':'')+'>/</kbd></label>'+tagFilters()+btn('filter','SlidersHorizontal','Filtres','btn'+(n?' active':''),n?'<span class="count">'+n+'</span>':'')+btn('sort','ArrowDownWideNarrow',orders[view.order],'btn',down,'aria-expanded="false"')+'<div class="segments" role="group" aria-label="Affichage">'+['grid','list'].map((m,i)=>btn(m,i?'List':'LayoutGrid',i?'Vue tableau':'Vue grille','tool '+(mode===m?'active':''),'','aria-pressed="'+(mode===m)+'"')).join('')+'</div>'
}
function card(p){
 const title=p.shortName||p.name
 return '<article class="card '+(title.length>18?'long':'')+'">'+cover(p,true)+'<div class="cardbody"><div class="cardtitle"><h3 title="'+esc(p.name)+'">'+esc(title)+'</h3>'+badge(p)+'</div><p class="cat">'+esc(p.cat)+'</p><div class="metadata"><span title="'+(p.excerpt?'Lignes de l’extrait':'Lignes de code')+'">'+ico('CodeXml')+lines(p)+'</span><span title="Durée des séances, IA incluse">'+ico('Clock3')+dur(p.t?.span,true)+'</span>'+status(p)+'</div></div><button class="hit" data-open="'+p.k+'" aria-label="Fiche de '+[esc(p.name),...tagsOf(p)].join(', ')+'"></button>'+mark(p)+'</article>'
}
function table(a){
 const head=[['alpha','Projet'],['','Tags'],['rank','Pertinence'],['','Portfolio'],['code','Lignes'],['time','Séances'],['ai','Dont IA'],['','Conseil'],['','Favori']]
 return '<div class="tablebox"><table><thead><tr>'+head.map(([k,l],i)=>'<th class="'+(i>=4&&i<7?'num':'')+'">'+(k?'<button data-order="'+k+'" class="'+(view.order===k?'active':'')+'">'+l+ico('ArrowDownUp')+'</button>':l)+'</th>').join('')+'</tr></thead><tbody>'+a.map(p=>'<tr data-open="'+p.k+'"><td><button class="lineitem" data-open="'+p.k+'">'+cover(p)+'<div><div class="list-title">'+esc(p.name)+'</div><div class="cat">'+esc(p.cat)+'</div></div></button></td><td>'+(tagBadges(p)||'<span class="secondary">—</span>')+'</td><td>'+badge(p)+'</td><td>'+status(p)+'</td><td class="num">'+lines(p)+'</td><td class="num">'+dur(p.t?.span)+'</td><td class="num">'+dur(p.t?.ai)+'</td><td>'+esc(p.act)+'</td><td>'+mark(p)+'</td></tr>').join('')+'</tbody></table></div>'
}
function filterLabel(k,v){
 return k==='rank'?(v==='other'?'Ciblée ou faible':('Pertinence '+labels[v].toLowerCase())):k==='hours'?'Dès '+v+' h':k==='min'?'Dès '+v+' lignes':k==='source'?({code:'Code mesuré',fragment:'Extrait seulement',none:'Sans mesure'})[v]:v
}
function renderResults(){
 const a=results(), filters=Object.entries(view.filters).filter(e=>e[1])
 const filt=!!(filters.length||view.q),ct=a.length+' projet'+(a.length!==1?'s':'')
 $('counter').textContent=ct
 $('applied').innerHTML=filt?'<strong>'+ct+'</strong>'+filters.map(([k,v])=>'<button data-reset="'+k+'" class="row">'+esc(filterLabel(k,v))+ico('X')+'</button>').join('')+'<button class="textlink" data-act="reset">Réinitialiser</button>':''
 const emptySelection=!baseRows().length&&view.page==='selection'
 const b=a.slice(0,view.cap)
 $('results').innerHTML=a.length?(mode==='grid'?'<div class="grid">'+b.map(card).join('')+'</div>':table(b)):'<div class="empty">'+ico(emptySelection?'Bookmark':'SearchX')+'<h2>'+(emptySelection?'Ta sélection est vide':'Aucun projet trouvé')+'</h2><p>'+(emptySelection?'Utilise le marque-page d’un projet pour le retrouver ici.':'Essaie un autre terme ou enlève un filtre.')+'</p><button class="btn primary" data-act="'+(emptySelection?'browse':'reset')+'">'+(emptySelection?'Parcourir les projets':'Réinitialiser la recherche')+'</button></div>'
 $('more').innerHTML=(a.length>view.cap?btn('more','Plus','Afficher plus')+'<span>'+b.length+' sur '+ct+'</span>':'')+(b.some(p=>p.excerpt)?'<span>* Lignes d’un extrait, volume complet inconnu.</span>':'')
}
function closeMenu(){
 $('menu').hidden=true
 if(menuOwner)menuOwner.setAttribute('aria-expanded','false')
 menuOwner=null
}
function pop(b,html){
 const same=b===menuOwner;closeMenu();if(same)return
 const m=$('menu');m.innerHTML=html;menuOwner=b;b.setAttribute('aria-expanded','true');m.hidden=false
 const r=b.getBoundingClientRect();m.style.top=(r.bottom+9+m.offsetHeight<innerHeight-8?r.bottom+9:Math.max(7,r.top-m.offsetHeight-9))+'px';m.style.left=Math.max(9,Math.min(innerWidth-m.offsetWidth-9,r.right-m.offsetWidth))+'px'
}
function sortMenu(b){
 pop(b,Object.entries(orders).map(([v,name])=>'<button class="poprow '+(view.order===v?'active':'')+'" data-order="'+v+'"><span>'+name+'</span>'+(view.order===v?ico('Check'):'')+'</button>').join(''))
}
function exportsMenu(b){
 pop(b,'<small>'+ (view.page==='stats'?'Tous les projets':results().length+' résultats')+'</small><button class="poprow" data-act="csv">'+ico('Table2')+'Exporter en CSV</button>'+(data.reports?'<div class="sep"></div><small>Relevé du '+date(data.date)+'</small><a class="poprow" href="inventaire.pdf" download="Projets-portfolio.pdf">'+ico('FileText')+'Rapport PDF</a><a class="poprow" href="inventaire.xlsx" download="Projets-portfolio.xlsx">'+ico('FileSpreadsheet')+'Classeur Excel</a>':'')+'<div class="sep"></div><button class="poprow" data-act="backup">'+ico('FileJson')+'Sauvegarde personnelle</button>')
}
function csv(){
 const a=view.page==='stats'?rows():results(),csvCell=v=>{let s=String(v??'');if(/^\s*[=+@-]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
 const header=['Projet','Domaine','Tags','Portfolio','Emplacement','Pertinence','Conseil','Proposition','Lignes de code','Extrait (lignes)','Séances (secondes)','Dont IA (secondes)','Temps personnel bas (min)','Temps personnel haut (min)','Ajouts Git','Retraits Git','Dernier échange UTC','Sélection','Décision','Notes','Site','Dépôt']
 const values=a.map(p=>[p.name,p.cat,tagsOf(p).join(' + '),placement(p),placement(p)===p.place?p.where:'',labels[p.rank],p.act,p.reason,p.n,p.excerpt,p.t?.span,p.t?.ai,p.from,p.to,p.git?.ins,p.git?.dele,p.t?.last,selected(p)?'Oui':'Non',decision(p),pref(p).note,p.link,p.repo])
 download('Folio-projets.csv','\ufeff'+[header,...values].map(line=>line.map(csvCell).join(';')).join('\r\n'),'text/csv;charset=utf-8')
}
function download(name,contents,type){const url=URL.createObjectURL(new Blob([contents],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}

const D=$('dialog')
function modal(body,key=null){
 if(!D.open) lastFocus=document.activeElement
 dialogId=key
 D.className=key?'drawer':''
 D.innerHTML=body+'<div role="status" id="dialogMsg"></div>'
 if(!D.open)D.showModal()
 D.scrollTop=0;D.querySelector('[autofocus], .close')?.focus({preventScroll:true})
}
function closeDialog(){if(!D.open)return;D.close();dialogId=null;lastFocus?.focus?.({preventScroll:true})}
const closeBtn=()=>btn('close','X','Fermer','close')
const caption=s=>'<div class="dialogTitle"><h2 id="modalName">'+esc(s)+'</h2>'+closeBtn()+'</div>'
const select=(name,label,opts,value,wide=false)=>'<label class="field '+(wide?'wide':'')+'">'+label+'<span class="fieldend"><select name="'+name+'">'+opt(opts,value)+'</select>'+ico('ChevronDown')+'</span></label>'
const input=(name,label,hold='',value='',attrs='',wide=false)=>'<label class="field '+(wide?'wide':'')+'">'+label+'<input '+attrs+' name="'+name+'" value="'+esc(value)+'" placeholder="'+esc(hold)+'"></label>'
const hint=(t,icon='Info')=>'<div class="hint">'+ico(icon)+'<span>'+t+'</span></div>'
const cancel='<button class="btn" type="button" data-act="close">Annuler</button>'
const unique=k=>[...new Set(rows().map(p=>p[k]).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'fr'))
function filterModal(){
 let f=view.filters
 const pick=(k,label,options)=>select(k,label,[['','Tout'],...options],f[k])
 modal('<form id="filters">'+caption('Filtrer les projets')+'<div class="dialogBody fields">'+pick('cat','Domaine',unique('cat'))+pick('rank','Pertinence',[...Object.entries(labels),['other','Ciblée ou faible']])+pick('act','Conseil',unique('act'))+pick('place','Place au portfolio',[...places,'Site lui-même'])+pick('acc','Accès',unique('acc'))+pick('source','Code disponible',[['code','Code mesuré'],['fragment','Extrait seulement'],['none','Sans mesure']])+input('min','Lignes minimum','0',f.min,'type="number" min="0" max="1000000000"')+input('hours','Heures minimum','0',f.hours,'type="number" step="any" min="0" max="100000"')+pick('tags','Tags',tagOptions)+select('choice','Ma décision',[['','Toutes'],...choices],f.choice)+'</div><div class="dialogActions"><button class="textlink start" type="button" data-act="zero">Tout effacer</button><button type="submit" class="btn primary" id="apply">Appliquer</button></div></form>');filterCount()
}
const formVals=f=>Object.fromEntries(new FormData(f).entries())
function filterCount(){let n=results(formVals($('filters'))).length;$('apply').textContent='Voir '+n+' projet'+(n===1?'':'s')}
function editModal(p=null){
 const opts=['Absent','Sélection','Atelier','Collection','Calendrier']
 modal('<form id="edit" data-key="'+(p?.k||'')+'">'+caption(p?'Modifier le projet':'Ajouter un projet')+'<div class="dialogBody fields">'+input('name','Nom du projet','Ex. Explorateur de cartes',p?.name||'','required autofocus maxlength="100"',true)+input('cat','Domaine','Ex. Jeu web',p?.cat||'','required list="types" maxlength="60"')+'<datalist id="types">'+opt(unique('cat'))+'</datalist>'+select('rank','Pertinence',Object.entries(labels),p?.rank||'B')+tagFields(p)+select('place','Portfolio',opts,p?placement(p):'Absent')+input('date','Dernière séance','',p?.t?.last||new Date().toLocaleDateString('sv-SE'),'type="date" min="1900-01-01" max="2999-12-31" required')+input('n','Lignes de code','Facultatif',p?.n??'','type="number" min="0" max="1000000000"')+input('minutes','Durée en minutes','Facultatif',p?.t?.span!=null?p.t.span/60:'','type="number" min="0" max="10000000"')+input('link','Lien du projet','https://…',p?.link||'','type="url" pattern="https?://.+"',true)+'<label class="field wide">Présentation ou recommandation<textarea name="reason" maxlength="1500" placeholder="Ce qui mérite d’être montré…">'+esc(p?.reason)+'</textarea></label><div class="wide">'+hint('Les ajouts et modifications sont enregistrés dans ce navigateur. Ton portfolio en ligne reste inchangé.','Lock')+'</div></div><div class="dialogActions">'+(p?'<button type="button" class="btn danger start" data-act="delete" data-key="'+p.k+'">Supprimer</button>':'')+cancel+'<button type="submit" class="btn primary">Enregistrer</button></div></form>')
}
function saveProject(form){
 const x=formVals(form),key=form.dataset.key||'mine'+Date.now(),prev=custom.find(o=>o.k===key)
 if(!x.name.trim()||!x.cat.trim()){notice('Précise le nom et le domaine.');return}
 if(x.link&&!safeURL(x.link)){notice('Le lien doit commencer par https:// ou http://');return}
 const p={k:key,id:prev?.id||Date.now(),order:prev?.order||-Date.now(),name:x.name.trim(),cat:x.cat.trim(),rank:x.rank,act:'Évaluer',reason:x.reason.trim(),link:safeURL(x.link),place:x.place,where:'',acc:x.link?'Lien personnel':'Travail privé',art:'icon',symbol:'Folder',n:x.n===''?null:+x.n,t:{last:x.date,first:x.date,span:x.minutes===''?null:+x.minutes*60},trace:'Saisie personnelle',level:'Ajout manuel',basis:'Saisie personnelle',local:true}
 const all=[p,...custom.filter(o=>o.k!==key)]
 if(!save('projects',all))return
 custom=all;setPref(p,{place:x.place,tags:cleanTags(new FormData(form).getAll('tags'))});closeDialog();view.order='recent';navigate('projects');details(p)
}
function deleteProject(k){
 const p=custom.find(x=>x.k===k);if(!p)return
 modal(caption('Supprimer ce projet ?')+'<div class="dialogBody"><p>'+esc(p.name)+' et ses notes seront retirés de ce navigateur.</p></div><div class="dialogActions">'+cancel+'<button class="btn danger" data-key="'+k+'" data-act="remove">Supprimer définitivement</button></div>')
}
const pair=(label,value)=>'<div class="detailrow"><span>'+label+'</span><b>'+esc(value)+'</b></div>'
const metric=(icon,name,s)=>'<div><span>'+ico(icon)+name+'</span><b>'+s+'</b></div>'
function details(p){
 if(!p)return
 const g=p.git,t=p.t,activePlace=placement(p),hasTime=t?.span!=null
 let info='<div class="pane-tools">'+closeBtn()+(p.local?btn('edit','Pencil','Modifier','tool'):'')+mark(p)+'</div>'+cover(p)+'<div class="details"><div class="between"><h2 id="modalName">'+esc(p.name)+'</h2>'+badge(p)+'</div><div class="byline"><span>'+esc(p.cat)+'</span>'+status(p)+(p.version?'<span>Version '+p.version+'</span>':'')+'</div>'
 info+=tagFields(p)
 info+='<div class="row">'+(link(p.link,'Globe',p.local?'Voir le projet':p.acc==='Carte publique'?'Voir la carte':p.place==='Site lui-même'?'Voir le portfolio':'Ouvrir le site','btn primary smallbtn')+link(p.repo,'CodeXml','GitHub','btn smallbtn')||hint(esc(p.acc),'Lock'))+'</div>'
 if(p.reason)info+='<div class="callout"><h3>'+ico('Sparkles')+(p.local?'Présentation':esc(p.act))+'</h3><p>'+esc(p.reason)+'</p></div>'
 info+='<div class="metricrow">'+metric('CodeXml',p.excerpt?'Extrait':'Lignes',lines(p))+metric('Clock3','Séances',dur(t?.span))+metric('Sparkles','Dont IA',dur(t?.ai))+'</div>'
 if(t?.n)info+=hint(fmt(t.n)+' échange'+(t.n>1?'s':'')+' · '+t.sessions+' séance'+(t.sessions>1?'s':'')+' · '+(t.first===t.last?date(t.first):'Du '+date(t.first)+' au '+date(t.last)))
 else info+=hint((p.local?'Saisie manuelle':'Durée de séance indisponible')+(t?.last?' · '+date(t.last):''))
 if(p.note)info+='<p class="secondary">'+esc(p.note)+'</p>'
 if(g||p.n!=null||p.excerpt){
 info+='<details><summary>Code et versions'+(g?' Git':'')+'</summary>'+pair('Source',p.trace)
 if(p.files)info+=pair('Fichiers de code',fmt(p.files))+pair('Tests inclus',fmt(p.tests)+' lignes')+pair('Données séparées',fmt(p.data)+' lignes')
 if(g)info+=pair('Commits',fmt(g.versions))+pair('Ajouts bruts',fmt(g.ins))+pair('Retraits bruts',fmt(g.dele))+pair('Solde brut',fmt(g.ins-g.dele))+pair('Premier commit',date(g.start))+pair('Dernier commit',date(g.end))+'<p class="secondary">Les volumes Git incluent les données et le dépôt initial. Une modification compte comme un ajout et un retrait.</p>'
 info+='</details>'}
 if(p.reports?.length)info+='<details><summary>Temps personnel estimé · '+dur(p.from*60)+' à '+dur(p.to*60)+'</summary><p class="secondary">Uniquement les périodes documentées dans les bilans de 2026. Ces durées sont indépendantes des séances.</p>'+p.reports.map(a=>pair(esc(a[0])+' · '+esc(a[1]),dur(a[2]*60)+' à '+dur(a[3]*60))).join('')+'</details>'
 if(p.calendar)info+=pair(esc(p.sourceTime),dur(p.calendar*60))
 info+='<div class="section"><div class="between"><h3>Mon suivi</h3><span class="noteconfirm" id="confirm"></span></div>'
 if(activePlace===p.place&&p.where)info+='<p class="secondary">Emplacement actuel · '+esc(p.where)+'</p>'
 info+='<div class="fields" style="margin-top:14px">'+(p.place==='Site lui-même'?'':select('place','Portfolio',places,activePlace))+select('choice','Ma décision',choices,decision(p))+'</div><label class="field" style="margin:15px 0 10px">Notes personnelles<textarea name="note" rows="3" maxlength="4000" placeholder="Idées, points à vérifier…">'+esc(pref(p).note)+'</textarea></label>'+hint('Suivi enregistré sur cet appareil, sans modification de ton portfolio.','Lock')+'</div></div>'
 modal('<div class="sheet">'+info+'</div>',p.k)
}
function infoModal(about=false){
 const text=about?'<div class="appinfo"><span class="avatar">'+esc(data.initials)+'</span>'+esc(data.name)+'</div><p>Folio rassemble les projets, séries et prototypes repérés dans l’historique ChatGPT et Codex, les dépôts Git et les dossiers de travail.</p><p>'+esc('Relevé du '+date(data.date))+'. Les favoris, notes et nouveaux projets sont conservés dans le navigateur actuel.</p><div class="row" style="margin:20px 0">'+link(data.url,'Globe','Mon portfolio','btn smallbtn')+'<button class="btn smallbtn" data-act="method">Méthode</button></div><h3>Mes données</h3><p class="secondary">Sauvegarde tes choix avant de changer de navigateur. L’import fusionne les ajouts sans écraser tes projets existants.</p><div class="row" style="margin-top:12px;flex-wrap:wrap">'+btn('backup','FileJson','Sauvegarder','btn smallbtn')+'<label class="btn smallbtn">'+ico('ArchiveRestore')+'Importer<input hidden id="restore" type="file" accept=".json,application/json"></label></div>':[
 ['Tags Dev et 3D','Dev regroupe les sites, applications, jeux et scripts. Le tag 3D couvre la modélisation, les scènes en volume et l’impression 3D. Un projet peut porter les deux tags. Active les deux filtres pour retrouver ces projets. Tu peux modifier les tags dans la fiche. Tes choix restent dans ce navigateur et sont inclus dans ta sauvegarde.'],
 ['Présence dans le portfolio','Les fiches principales, l’Atelier, les collections et les créations Inktober sont inclus. Un hébergement sur GitHub Pages ne suffit pas pour compter un projet comme présent. Le portfolio lui-même est compté à part.'],
 ['Fort potentiel','Projets absents à forte pertinence pour le développement web, les métiers du tarif ou la création. Une pertinence ciblée indique un intérêt pour un public précis. Les exercices et les travaux personnels présentent souvent un intérêt plus faible.'],
 ['Lignes actuelles','Lignes non vides, commentaires et tests compris, hors données, dépendances et doublons identifiables. Un astérisque désigne un extrait. « n.d. » signifie que la mesure manque ou ne s’applique pas.'],
 ['Durée des séances','Les intervalles des réponses terminées sont réunis par projet, pauses de dix minutes au maximum incluses. Les échanges interrompus, de trois heures et plus et les tâches périodiques identifiées sont écartés. Les séances incluent le temps de réponse de l’IA et peuvent se chevaucher entre projets.'],
 ['Temps personnel','Le détail des bilans reprend uniquement les périodes documentées. Ces estimations ne s’ajoutent ni au temps de réponse de l’IA ni aux séances.'],
 ['Mise à jour et export','Le relevé initial reste daté. Les projets ajoutés ici, les favoris et les notes restent dans ce navigateur. Le CSV reprend les résultats filtrés et les choix locaux. Les rapports d’origine conservent les chiffres de leur date de création.']].map(([t,s])=>'<h3>'+t+'</h3><p>'+s+'</p>').join('')
 modal(caption(about?'À propos de Folio':'Comprendre les chiffres')+'<div class="dialogBody">'+text+'</div>')
}

function renderStats(){
 const a=rows(),s=series(a),uncounted=a.filter(p=>state(p)==='self').length,code=a.filter(p=>p.n!=null),times=a.filter(p=>p.t?.span!=null),withReport=a.filter(p=>p.from!=null).sort((a,b)=>b.from-a.from)
 const k=view.chart,top=a.filter(p=>measure(p,k)!=null).sort(orderBy(k)).slice(0,8),max=Math.max(1,...top.map(p=>measure(p,k)))
 const colors=['#7755ed','#38b58a','#f7a353','#adb3c6']
 const groups=[['top','Absents à fort potentiel',s.top.length],['other','Autres absents',s.no.length-s.top.length],['yes','Au portfolio',s.yes.length],['self','Portfolio lui-même',uncounted]]
 let pct=0;const gr=groups.map(([_,l,n],j)=>{let start=pct;pct+=100*n/Math.max(a.length,1);return colors[j]+' '+start+'% '+pct+'%'}).join(',')
 const score=(scope,icon,label,value,sub)=>'<button class="panel statcard" data-jump="'+scope+'"><span class="row">'+ico(icon)+label+'</span><b>'+fmt(value)+'</b><span class="secondary">'+sub+'</span></button>'
 $('stats').innerHTML='<div class="statcards">'+score('all','Layers','Projets recensés',a.length,times.length+' avec une durée')+score('top','Sparkles','Fort potentiel',s.top.length,'À envisager pour le site')+score('code','CodeXml','Lignes de code',code.reduce((v,p)=>v+p.n,0),code.length+' projets mesurés')+score('book','Bookmark','Ma sélection',a.filter(selected).length,'Enregistrée sur cet appareil')+'</div><div class="dash"><section class="panel"><div class="between"><h3>Projets les plus importants</h3><span class="fieldend"><select aria-label="Comparer par" id="chartChoice">'+opt([['time','Séances'],['code','Lignes de code'],['ai','Temps IA'],['git','Ajouts Git']],k)+'</select>'+ico('ChevronDown')+'</span></div><div class="chart">'+top.map(p=>'<button class="statrow" data-open="'+p.k+'"><span class="sname">'+esc(p.name)+'</span><span class="track"><span style="width:'+(100*measure(p,k)/max)+'%"></span></span><span class="snum">'+(k==='time'||k==='ai'?dur(measure(p,k),true):fmt(measure(p,k)))+'</span></button>').join('')+'</div><p class="secondary">'+({time:'Séances reconstituées, IA incluse. Plusieurs projets peuvent se chevaucher.',code:'Code et tests actuels, hors données et extraits isolés.',ai:'Temps de réponse inclus dans les séances, hors pauses.',git:'Lignes ajoutées dans Git, y compris les données et le dépôt initial.'})[k]+'</p></section><section class="panel"><h3>Présence au portfolio</h3><div class="donut" style="background:conic-gradient('+gr+')"><b>'+a.length+'</b></div><div class="key">'+groups.map(([key,l,n],i)=>n?'<button data-jump="'+key+'"><i style="background:'+colors[i]+'"></i>'+l+'<b>'+n+'</b></button>':'').join('')+'</div></section><section class="panel wide"><h3>Temps personnel estimé</h3><p class="secondary">Les bilans couvrent des périodes partielles. Ouvre une fiche pour consulter le détail.</p><div class="tablebox compact"><table><thead><tr><th>Projet</th><th>Bilans</th><th>Estimation basse</th><th>Estimation haute</th><th>Temps des séances</th></tr></thead><tbody>'+withReport.map(p=>'<tr data-open="'+p.k+'"><td><button class="textlink" data-open="'+p.k+'">'+esc(p.name)+'</button></td><td>'+p.reports.length+'</td><td>'+dur(p.from*60)+'</td><td>'+dur(p.to*60)+'</td><td>'+dur(p.t?.span)+'</td></tr>').join('')+'</tbody></table></div></section></div>'
}
function restoreBackup(file){
 if(!file)return
 const read=async()=>{
 if(file.size>5e6)throw Error()
 const a=JSON.parse(await file.text())
 if(a.format!=='folio-1'||!Array.isArray(a.custom)||typeof a.prefs!=='object'||!a.prefs||a.custom.length>2000)throw Error()
 const unique=new Set(rows().map(p=>p.k)),all=[...custom]
 const short=(x,n=120)=>typeof x==='string'?x.slice(0,n):''
 for(let p of a.custom){
  if(!/^mine[0-9]{10,16}$/.test(p.k)||!short(p.name)||!short(p.cat)||!['A','B','C'].includes(p.rank)||!places.includes(p.place)||!Number.isSafeInteger(p.id)||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(p.t?.last)||isNaN(Date.parse(p.t.last)))throw Error()
  if(unique.has(p.k))continue
  unique.add(p.k)
  all.push({local:true,k:String(p.k),id:p.id,order:-p.id,name:short(p.name),cat:short(p.cat,60),place:p.place,rank:p.rank,reason:short(p.reason,1500),link:safeURL(p.link),act:'Évaluer',art:'icon',symbol:'Folder',n:Number.isInteger(p.n)&&p.n>=0?p.n:null,t:{last:p.t.last,first:p.t.last,span:Number.isFinite(p.t.span)&&p.t.span>=0?p.t.span:null},acc:safeURL(p.link)?'Lien personnel':'Travail privé',trace:'Saisie personnelle'})
 }
 let merged={...prefs}
 for(const [k,p] of Object.entries(a.prefs)){
 if(!unique.has(k)||!p||typeof p!=='object')continue
 const q={star:p.star===true,note:short(p.note,4000),choice:choices.includes(p.choice)?p.choice:choices[0]}
 if(places.includes(p.place)&&find(k)?.place!=='Site lui-même')q.place=p.place
  if(Array.isArray(p.tags))q.tags=cleanTags(p.tags)
  merged[k]={...q,...merged[k],star:q.star||!!merged[k]?.star}
 }
 if(!save('projects',all)||!save('prefs',merged))return
 custom=all;prefs=merged;closeDialog();render();notice('Sauvegarde importée')
 }
 read().catch(()=>notice('Fichier invalide. Choisis une sauvegarde Folio.'))
}
function run(action,b){
 const p=dialogId?find(dialogId):null
 switch(action){
 case 'close':closeDialog();break
 case 'about':infoModal(true);break
 case 'method':infoModal(false);break
 case 'theme':dark=!dark;save('night',dark);document.documentElement.classList.toggle('dark',dark);renderNav();break
 case 'export':exportsMenu(b);break
 case 'csv':csv();break
 case 'backup':download('Folio-sauvegarde.json',JSON.stringify({format:'folio-1',custom,prefs},null,1),'application/json');break
 case 'sort':sortMenu(b);break
 case 'filter':filterModal();break
 case 'zero':$('filters').querySelectorAll('select,input').forEach(f=>f.value='');filterCount();break
 case 'clear':view.q='';$('q').value='';$('q').dispatchEvent(new Event('input',{bubbles:true}));$('q').focus();break
 case 'reset':reset();render();break
 case 'browse':navigate('projects');break
 case 'grid':case 'list':mode=action;save('layout',mode);renderBar();renderResults();break
 case 'more':view.cap+=24;renderResults();break
 case 'add':editModal();break
 case 'edit':editModal(p);break
 case 'delete':deleteProject(b.dataset.key);break
 case 'remove':custom=custom.filter(x=>x.k!==b.dataset.key);delete prefs[b.dataset.key];save('projects',custom);save('prefs',prefs);closeDialog();render();notice('Projet supprimé');break
 case 'mark':{
 const x=find(b.dataset.key),star=!selected(x)
 if(!setPref(x,{star}))return
 if(D.open)b.outerHTML=mark(x)
 render()
 if(!D.open)notice(star?'Projet ajouté à ma sélection':'Projet retiré de ma sélection')
 break}
 }
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button,a,[data-open]')
 if(b!==menuOwner)closeMenu()
 if(!b){if(e.target===D){const r=D.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}return}
 const a=b.dataset
 if(a.go)navigate(a.go)
 else if(a.scope){view.scope=a.scope;view.cap=24;renderScopes();renderResults();$('scopes').querySelector('.active')?.scrollIntoView({block:'nearest',inline:'nearest'})}
 else if(a.tag)toggleTag(a.tag)
 else if(a.reset){view.filters[a.reset]='';view.cap=24;renderBar();renderResults()}
 else if(a.order){view.order=a.order;view.cap=24;renderBar();renderResults()}
 else if(a.open)details(find(a.open))
 else if(a.jump){
  const k=a.jump
  if(k==='book')navigate('selection')
  else if(k==='self')details(rows().find(p=>state(p)==='self'))
  else{
   navigate('projects',k==='code'?'all':k==='other'?'no':k)
   if(k==='code'){view.order='code';view.filters.source='code';renderBar();renderResults()}
   if(k==='other'){view.filters.rank='other';renderBar();renderResults()}
  }
 }
 else if(a.act)run(a.act,b)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!$('menu').hidden){let b=menuOwner;closeMenu();b?.focus()}else if(!D.open&&e.target.id==='q')run('clear')}
 if(e.key==='/'&&!D.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&view.page!=='stats'&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();$('q')?.focus()}
})
window.addEventListener('resize',closeMenu)
window.addEventListener('scroll',closeMenu,{passive:true})
D.addEventListener('cancel',e=>{e.preventDefault();closeDialog()})
document.addEventListener('input',e=>{
 const f=e.target
 if(f.id==='q'){view.q=f.value;view.cap=24;$('bar').querySelector('kbd').hidden=!!f.value;$('bar').querySelector('[data-act=clear]').hidden=!f.value;renderResults()}
 else if(f.closest('#filters'))filterCount()
 else if(f.name==='note'&&dialogId){if(setPref(find(dialogId),{note:f.value}))$('confirm').textContent='Enregistré'}
})
document.addEventListener('change',e=>{
 const f=e.target
 if(f.id==='chartChoice'){view.chart=f.value;renderStats()}
 if(f.id==='restore'){restoreBackup(f.files[0]);f.value=''}
 if(D.open&&dialogId&&f.name==='tags'){
  const tags=cleanTags([...D.querySelectorAll('input[name="tags"]:checked')].map(el=>el.value))
  if(setPref(find(dialogId),{tags})){
   if(view.page!=='stats')renderResults()
   D.querySelector('.tag-saved').textContent='Enregistré'
  }
 }
 if(D.open&&dialogId&&['choice','place'].includes(f.name)){
  const p=find(dialogId)
  if(setPref(p,{[f.name]:f.value})){
   const top=D.scrollTop;render();details(p);D.scrollTop=top;$('confirm').textContent='Enregistré'
  }
 }
})
D.addEventListener('close',()=>{if(!D.open&&view.page!=='stats'&&view.q)renderResults()})
document.addEventListener('submit',e=>{
 e.preventDefault();const f=e.target
 if(f.id==='filters'){view.filters=formVals(f);view.cap=24;closeDialog();renderBar();renderResults()}
 if(f.id==='edit')saveProject(f)
})
render()
})()
