import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {rate} from '../game/rarity.ts'
import {bonus, valueOf} from '../game/themes.ts'
import {commitRoom,prepareAnswer,closeCounts} from '../game/history.ts'
import extra from '../game/data/ajouts.json' with {type:'json'}
import {cast,castIndex} from '../game/cast.ts'
import {nickname} from '../game/nickname.ts'
import {finale,focusMoment,moments,queueMoments,playPose,remaining,resultPose,signalLife,success} from '../game/show.ts'
import {closingMs,contactMs,holdMs,releaseMs,lampMs,lastPresses,movement,press,verdict} from '../game/buzzer.ts'
import {admit,create,apply,view,refresh} from '../game/engine.ts'
import {themes} from '../game/themes.ts'
import {lookup,distance} from '../game/validation.ts'
import lexique from '../game/data/lexique.json' with {type:'json'}
import catalogue from '../game/data/catalogue.json' with {type:'json'}

function salon(n=2){
  const r=create('ABCDEF')
  const players=Array.from({length:n},(_,i)=>admit(r,{name:'Alien '+i,character:cast[i].id},100))
  return {r,players,act:(i,action,value='',elapsed=500)=>apply(r,players[i],{action,round:r.round,value},r.start+elapsed)}
}
const ten=['Marie Cuire','Simone Veil','Marion Cotillard','Bardot','Piaf','Jeanne d Arc','Coco Chanel','Deneuve','Simone de Beauvoir','George Sand']
test('28 thèmes jouables, au moins dix réponses distinctes dans chaque liste',()=>{
 assert.equal(themes.length,28)
 const bank={...lexique,...catalogue}
 for(const {id} of themes){
   const accepted=new Set(bank[id].split('|').slice(0,25).map(v=>lookup(id,v.split('=')[0])).filter(Boolean))
   assert.ok(accepted.size>=10,id)
 }
})
test('accords, accents, surnoms, fautes, espaces et refus',()=>{
 assert.equal(distance('banane','bannae',1),1)
 for(const [key,value,canonical] of [
  ['femmes','MaRIe Cuire','Marie Curie'],['femmes','Cotilard','Marion Cotillard'],['femmes','BEAUVOIR','Simone de Beauvoir'],
  ['femmes','edith-piaf','Édith Piaf'],['femmes','Chanel','Coco Chanel'],['femmes','Dupont',null],
  ['femmes','test',undefined],['femmes','banane',undefined],['femmes','xyzzyzz',undefined],
  ['pays','Frnace','France'],['pays','les Etats Unis','États-Unis'],['pays','Paris',undefined],['pays','France2',undefined],
  ['villes','St Étienne','Saint-Étienne'],['villes','Toulose','Toulouse'],['fruits','les peches','Pêche'],['elements','Fe','Fer']
 ])assert.equal(lookup(key,value),canonical,value)
})
test('les pseudos sont obligatoires et distincts, huit aliens différents par salon',()=>{
 const {r}=salon(2)
 assert.throws(()=>admit(r,{name:'  '},100))
 assert.throws(()=>admit(r,{name:'aliEN 0'},100))
 const full=salon(8)
 assert.equal(new Set(full.players.map(p=>p.avatar)).size,8)
 assert.throws(()=>admit(full.r,{name:'Trop'},100))
})
test('le salon vérifie les pseudos comme le champ de saisie',()=>{
 const {r}=salon(2)
 for(const [text,reason] of [['  ','pseudo'],['-Zig','Commence'],['CapitaineCosmos!','« ! »'],['12345678901234567','16']]){
   const {error}=nickname(text)
   assert.ok(error.includes(reason))
   assert.throws(()=>admit(r,{name:text},200),e=>e.message===error)
 }
 for(const name of ['  Ne\u0301bula   XY  ','CapitaineCosmos7','DJ_X-11','L’Orbite.2']){
   const profile=nickname(name)
   assert.equal(profile.error,'')
   assert.equal(admit(r,{name},200).name,profile.name)
 }
 assert.equal(nickname('  Ne\u0301bula  XY  ').name,'Nébula XY')
})
const studioFile=key=>readFileSync(new URL('../public/studio/'+key+'.webp',import.meta.url))
test('enseigne transparente, deux boucles de 2,8 s et un rendu fixe',async()=>{
 const {default:sharp}=await import('sharp')
 const still=await sharp(studioFile('logo')).metadata()
 assert.deepEqual([still.width,still.height,still.hasAlpha],[1664,852,true])
 for(const [key,w,h,frames] of [['pulse',832,426,56],['pulse-mini',520,266,42]]){
   const data=studioFile(key)
   const m=await sharp(data,{animated:true}).metadata()
   assert.deepEqual([m.width,m.pageHeight,m.pages,m.hasAlpha,m.loop],[w,h,frames,true,0])
   assert.equal(m.delay.reduce((a,b)=>a+b,0),2800)
   if(key==='pulse-mini')assert.ok(data.length<1024*1024)
   const snapshot=page=>sharp(data,{page}).resize(152).raw().toBuffer()
   const first=await snapshot(0)
   const beat=await snapshot(Math.round(frames*.1))
   assert.ok(first.some((v,i)=>i%4===3&&v===0))
   assert.ok(beat.reduce((n,v,i)=>n+Number(Math.abs(v-first[i])>19),0)>400)
 }
})
test('deux cadrages du plateau, pupitres 3D et projecteurs inclinables',async()=>{
 const {default:sharp}=await import('sharp')
 for(const [key,w,h,alpha] of [
   ['arena',2560,1440,false],['vertical',1160,1479,false],['aqua',1050,580,true],['rose',1050,580,true],
   ['support',384,384,true],['cyan',512,512,true],['pink',512,512,true],
   ['fan-a',264,264,true],['fan-b',264,264,true]
 ]){
   const m=await sharp(studioFile(key)).metadata()
   assert.deepEqual([m.format,m.width,m.height,m.hasAlpha],['webp',w,h,alpha],key)
 }
 for(const color of ['cyan','pink']){
   const data=studioFile(color+'-tilt')
   const m=await sharp(data).metadata()
   assert.deepEqual([m.width,m.height,m.hasAlpha],[21*280,280,true])
   const frame=n=>sharp(data).extract({left:n*280,top:0,width:280,height:280}).resize(92).raw().toBuffer()
   const a=await frame(0),b=await frame(20)
   assert.ok(a.reduce((n,v,i)=>n+Number(Math.abs(v-b[i])>32),0)>900)
 }
})
test('douze candidats avec leurs rendus en WebP',()=>{
 assert.equal(cast.length,12)
 assert.equal(new Set(cast.map(c=>c.id)).size,12)
 assert.equal(new Set(cast.map(c=>c.name)).size,12)
 for(const {id:name} of cast){
   const bytes=readFileSync(new URL('../public/cast/'+name+'.webp',import.meta.url))
   assert.equal(bytes.toString('ascii',8,12),'WEBP')
   assert.equal(bytes.readUInt32LE(4)+8,bytes.length)
 }
})
test('chaque alien possède deux animations transparentes de 3,2 secondes en boucle',async()=>{
 const {default:sharp}=await import('sharp')
 for(const {id} of cast)for(const [folder,size,frames] of [['stage',544,64],['mini',216,48]]){
   const url=new URL('../public/cast/'+folder+'/'+id+'.webp',import.meta.url)
   const data=readFileSync(url)
   const meta=await sharp(data,{animated:true}).metadata()
   assert.equal(meta.format,'webp',id)
   assert.equal(meta.hasAlpha,true,id)
   assert.deepEqual([meta.width,meta.pageHeight,meta.pages,meta.loop],[size,size,frames,0],id)
   assert.equal(meta.delay.reduce((a,b)=>a+b,0),3200,id)
   const sample=page=>sharp(data,{page}).resize(72).raw().toBuffer()
   const start=await sample(0)
   const gesture=await sample(Math.floor(frames/3))
   const changed=gesture.reduce((n,value,k)=>n+Number(Math.abs(start[k]-value)>25),0)
   assert.ok(changed>200,id+' doit changer de pose')
 }
})
test('réservation, choix simultanés, libération et reconnexion',()=>{
 const {r,players,act}=salon()
 assert.throws(()=>admit(r,{name:'Sam',character:'inconnu'},101),/liste/)
 assert.throws(()=>admit(r,{name:'Sam',character:'nova'},101),err=>err.taken.join(',')==='0,1')
 act(1,'character','lune')
 assert.equal(players[1].avatar,castIndex('lune'))
 assert.throws(()=>act(0,'character','lune'),/déjà pris/)
 assert.equal(players[0].avatar,castIndex('ziggy'))
 const extra=admit(r,{name:'Sam',character:'nova'},550)
 assert.deepEqual(view(r,extra,550,1).taken,[0,11])
 players[0].seen=extra.seen=45000
 refresh(r,47000)
 assert.throws(()=>act(0,'character','lune',47001),/déjà pris/)
 players[1].seen=47002
 act(1,'leave','',47003)
 act(0,'character','lune',47004)
 assert.deepEqual(view(r,extra,47005,2).taken,[11])
})
test('le personnage reste fixe en jeu et le changement au bilan conserve les points',()=>{
 const {r,players,act}=salon()
 act(0,'choose','femmes')
 act(0,'start')
 assert.throws(()=>act(1,'character','mochi'),/entre deux manches/)
 act(1,'answer','Piaf')
 act(1,'quit')
 assert.throws(()=>act(1,'character','mochi'),/entre deux manches/)
 act(0,'quit')
 act(1,'character','mochi')
 assert.equal(view(r,players[0],r.stop,2).players[1].avatar,castIndex('mochi'))
 act(0,'start')
 assert.equal(players[1].total.score,10)
 assert.equal(players[1].avatar,castIndex('mochi'))
})
test('la migration des anciens avatars est appliquée une seule fois',()=>{
 const {r,players,act}=salon()
 delete r.roster
 players[0].avatar=236
 players[1].avatar=347
 refresh(r,200)
 assert.deepEqual(players.map(p=>p.avatar),[6,7])
 act(1,'character','pixel')
 refresh(r,600)
 assert.equal(players[1].avatar,10)
 assert.ok(![6,10].includes(admit(r,{name:'Ancien',avatar:236},700).avatar))
})
test('seul l’hôte gère le thème et le départ, manche et chronomètre contrôlés',()=>{
 const {act,r,players}=salon()
 assert.throws(()=>act(1,'choose','foot'))
 assert.throws(()=>act(1,'start'))
 act(0,'start')
 assert.throws(()=>act(0,'answer','A',-1))
 assert.throws(()=>apply(r,players[0],{action:'quit',round:0},r.start+12))
})
test('mêmes noms entre joueurs, doublons et propositions privées',()=>{
 const {act,r,players}=salon()
 act(0,'choose','femmes')
 act(0,'start')
 assert.equal(act(0,'answer','Edith Piaf').kind,'ok')
 assert.equal(act(0,'answer','Piaf').kind,'twice')
 assert.equal(act(0,'answer','xyzxyzy').kind,'wrong')
 assert.equal(players[0].attempts,2)
 const other=view(r,players[1],r.start+500,3)
 assert.deepEqual(other.players[0].answers,[])
 assert.equal(other.players[0].count,1)
 for(const p of players)assert.ok(!JSON.stringify(other).includes(p.secret))
 assert.equal(act(1,'answer','piaf').kind,'ok')
})
test('bonus décroissant, chronos individuels, bilan et cumul',()=>{
 const {act,r,players}=salon()
 act(0,'choose','femmes')
 act(0,'start')
 for(const i of [1,0])ten.forEach((v,k)=>assert.equal(act(i,'answer',v,(k+1)*(i?1000:2000)).kind,'ok',v))
 assert.equal(r.phase,'results')
 const out=view(r,players[0],r.stop,4)
 assert.deepEqual(out.players.map(p=>p.points),[116,151])
 assert.deepEqual(out.players.map(p=>p.total.rarityPoints),[1,1])
 assert.deepEqual(out.players.map(p=>p.elapsed/p.count),[2000,1000])
 assert.equal(out.players[1].answers.length,10)
 assert.equal(players[1].total.wins,1)
 assert.equal(r.selection,'random')
 act(0,'start')
 assert.notEqual(r.topic,'femmes')
 act(0,'quit');act(1,'quit')
 assert.equal(players[1].total.rounds,2)
 assert.equal(players[1].total.score,151)
})
test('le premier à finir peut demander de passer puis retirer son vote',()=>{
 const {act,r,players}=salon()
 act(0,'choose','femmes');act(0,'start')
 for(const v of ten)act(0,'answer',v)
 act(0,'vote','yes')
 assert.equal(r.phase,'playing')
 act(0,'vote','no')
 act(1,'vote','yes')
 assert.equal(r.phase,'playing')
 act(0,'vote','yes',3000)
 assert.equal(r.phase,'results')
 assert.equal(players[0].elapsed,500)
 assert.equal(players[1].elapsed,3000)
 assert.equal(players[1].total.valid,0)
})
test('abandon partiel, vote majoritaire et pas de double comptage',()=>{
 const {act,r,players}=salon(3)
 act(0,'choose','femmes');act(0,'start')
 act(1,'answer','Piaf');act(1,'answer','Bardot');act(1,'quit','',4600)
 assert.throws(()=>act(1,'answer','Deneuve'))
 act(1,'vote','yes',4700);act(0,'vote','yes',4800)
 assert.equal(r.phase,'results')
 assert.equal(players[1].total.score,20)
 assert.equal(players[1].elapsed/players[1].answers.length,2300)
 refresh(r,r.stop+900)
 assert.equal(players[0].total.rounds,1)
})
test('arrivée tardive, déconnexion, transfert de la main et manche suivante',()=>{
 const {act,r,players}=salon()
 act(0,'start')
 const late=admit(r,{name:'Zig'},r.start+200)
 assert.equal(late.status,'waiting')
 players[1].seen=late.seen=r.start+44000
 refresh(r,r.start+46000)
 assert.equal(r.host,players[1].id)
 assert.equal(players[0].status,'left')
 act(1,'quit','',47000)
 act(1,'start','',47500)
 assert.equal(late.status,'playing')
 assert.equal(r.players.length,2)
})
test('base élargie, accords des locutions et variantes canoniques',()=>{
 const size=bank=>Object.values(bank).reduce((n,v)=>n+v.split('|').length,0)
 assert.ok(size(extra)>75000)
 for(const [id,value,canonical] of [
  ['fruits','dES Fruits du Dragon','Fruit du dragon'],['fruits','pitahaya','Fruit du dragon'],
  ['fruits','des fraises des bois','Fraise des bois'],['fruits','nashi','Nashi'],['fruits','pomme de pin',undefined],
  ['mammiferes','poulain','Cheval'],['legumes','les haricots verts','Haricot vert'],
  ['arbres','gingko','Ginkgo'],['pates','bavette','Bavette'],['jeux','Top 10','Top Ten'],
  ['jeux','le ticket to ride','Les Aventuriers du rail'],['metiers','sapeuse pompière','Pompier'],
  ['metiers','archéologue','Archéologue'],['metiers','développeuses','Développeur'],
  ['pays','Netherlands','Pays-Bas'],['hommes','napoléon','Napoléon Bonaparte'],
  ['femmes','Marie Antoinette','Marie-Antoinette'],['femmes','Marie Gouze','Olympe de Gouges'],
  ['chanson','Julien Mari','Jul'],['foot','Grizou','Antoine Griezmann'],['cinema','The Rock','Dwayne Johnson']
 ])assert.equal(lookup(id,value),canonical,id+' '+value)
})
test('fréquences et estimation donnent quatre niveaux, le premier à dix reste devant',()=>{
 assert.deepEqual(['Pomme','Mirabelle','Griotte','Ramboutan'].map(word=>valueOf(rate('fruits',word))),[10,11,12,13])
 assert.equal(rate('fruits','Ramboutan',60,90).tier,0)
 assert.equal(rate('fruits','Banane',1,250).tier,3)
 assert.equal(rate('villes','Paris').tier,0)
 assert.ok(bonus(1)+100>bonus(2)+130)
 for(let i=2;i<=8;i++)assert.ok(bonus(i-1)>bonus(i))
})
test('même valeur pour tous, aucun mot ni historique adverse divulgué avant le bilan',()=>{
 const {act,r,players}=salon()
 act(0,'choose','fruits');act(0,'start')
 const match='Ramboutan'
 act(0,'answer',match)
 const hidden=view(r,players[1],r.start+500,3)
 assert.deepEqual(hidden.ratings,[])
 assert.equal(hidden.players[0].points,13)
 apply(r,players[1],{action:'answer',value:match,round:1},r.start+650,{match,previous:7,plays:7})
 assert.equal(r.ratings.length,1)
 act(0,'quit');act(1,'quit')
 assert.deepEqual(view(r,players[0],r.stop,4).players.map(p=>p.points),[13,13])
 act(0,'start')
 assert.deepEqual(r.ratings,[])
 assert.equal(players[1].total.rarityPoints,3)
})
test('les salons déjà ouverts gardent leur ancien barème jusqu’à la manche suivante',()=>{
 const {r,players,act}=salon()
 act(0,'choose','femmes');act(0,'start');delete r.ratings
 for(const i of [1,0])for(const answer of ten)act(i,'answer',answer)
 assert.deepEqual(players.map(p=>p.total.score),[145,150])
 act(0,'start')
 assert.deepEqual(r.ratings,[])
})
test('écritures SQLite atomiques, concurrence, persistance par thème et compteur final',async()=>{
 const sql=new DatabaseSync(':memory:')
 try{
   for(const file of ['0000_lonely_mandrill.sql','0001_stale_skin.sql'])sql.exec(readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8'))
   const db={
     prepare(query){
       const stmt=sql.prepare(query)
       return {bind:(...args)=>({run:()=>({meta:stmt.run(...args)}),all:()=>({results:stmt.all(...args)})})}
     },
     batch(stmts){
       sql.exec('BEGIN')
       try{ const out=stmts.map(stmt=>stmt.run());sql.exec('COMMIT');return out }
       catch(err){sql.exec('ROLLBACK');throw err}
     }
   }
   const {r,act}=salon()
   act(0,'choose','fruits');act(0,'start')
   sql.prepare("INSERT INTO rooms VALUES(?,1,100,'{}')").run(r.code)
   const query={action:'answer',value:'pitaya'}
   const prepared=await prepareAnswer(db,r,query)
   assert.deepEqual(prepared,{match:'Fruit du dragon',plays:0,previous:0})
   const name=prepared.match
   assert.equal(await commitRoom(db,r,1,100,'{}',name,true),true)
   assert.equal(await commitRoom(db,r,1,100,'{}',name,true),false)
   assert.equal(await commitRoom(db,r,2,100,'{}','Pomme',false),true)
   assert.deepEqual(await prepareAnswer(db,r,{...query,value:'pitahaya'}),{match:name,previous:1,plays:1})
   assert.equal((await prepareAnswer(db,{...r,topic:'couleurs'},{...query,value:'orange'})).plays,0)
   r.ratings=[rate('fruits',name),rate('fruits','Pomme')]
   await closeCounts(db,r,name)
   assert.deepEqual(r.ratings.map(a=>a.total),[2,1])
   sql.exec("CREATE TRIGGER reject_update BEFORE UPDATE ON rooms BEGIN SELECT RAISE(ABORT,'forced'); END")
   await assert.rejects(commitRoom(db,r,3,200,'{}',name,true),/forced/)
   assert.equal(sql.prepare("SELECT uses FROM answer_counts WHERE answer=?").get(name).uses,1)
 }finally{sql.close()}
})
test('tirage aléatoire sans répétition avant épuisement',()=>{
 const {act,r,players}=salon(1)
 const pool=new Set()
 for(let n=0;n<themes.length;n++){
  act(0,'start')
  players[0].seen=r.start
  pool.add(r.topic)
  act(0,'quit')
 }
 assert.equal(pool.size,themes.length)
})

test('72 réactions transparentes, six gestes distincts par alien',async()=>{
 const {default:sharp}=await import('sharp')
 const frameCounts={yes:12,think:12,wrong:12,wow:16,win:16,sad:16}
 const seen=new Set()
 for(const {id} of cast)for(const [kind,n] of Object.entries(frameCounts)){
   const bytes=readFileSync(new URL('../public/cast/reactions/'+id+'/'+kind+'.webp',import.meta.url))
   const side=kind==='win'?256:208
   const info=await sharp(bytes).metadata()
   const label=id+' '+kind
   assert.deepEqual([info.format,info.width,info.height,info.hasAlpha],['webp',n*side,side,true],label)
   const frame=offset=>sharp(bytes).extract({left:offset*side,top:0,width:side,height:side}).resize(72).raw().toBuffer()
   const first=await frame(0), peak=await frame(4)
   const changed=peak.reduce((a,v,i)=>a+Number(Math.abs(v-first[i])>25),0)
   assert.ok(changed>240,label+' doit bouger')
   assert.ok(peak.some((v,i)=>i%4===3&&v>200),label+' doit être visible')
   seen.add(peak.toString('base64'))
 }
 assert.equal(seen.size,72)
})
test('les effets d’ambiance sont des fichiers audio locaux',()=>{
 for(const clip of ['fans','sweep','roll','wonder']){
   const file=readFileSync(new URL('../public/sounds/'+clip+'.mp3',import.meta.url))
   assert.ok(file.length>2600&&file.length<150000,clip)
   assert.ok(file.toString('ascii',0,3)==='ID3'||file[0]===255,clip)
 }
})
test('top départ sur l’horloge du salon, aucun geste avant le départ',()=>{
 const {r,act,players}=salon()
 act(0,'start')
 assert.deepEqual([3500,3000,2450,2000,1100,1000,1,0,-1].map(ms=>remaining(r.start,r.start-ms)),[3,3,3,2,2,1,1,0,0])
 assert.throws(()=>act(1,'answer','Ramboutan',-1),/décompte/)
 assert.equal(players[1].signal,undefined)
})
test('gestes éphémères sans mot envoyé aux autres joueurs, ni rejeu au sondage ou à la reconnexion',()=>{
 const {r,act,players}=salon()
 act(0,'choose','fruits');act(0,'start')
 const rival=(v,t)=>view(r,players[1],r.start+t,v)
 const first=rival(4,0)
 act(0,'answer','Ramboutan',325)
 const next=rival(5,1020)
 const out=next.players[0]
 assert.equal(out.signal.kind,'jackpot')
 assert.deepEqual(out.signal,{kind:'jackpot',at:r.start+325,tier:3})
 assert.equal(out.attempts,0)
 assert.deepEqual(out.answers,[])
 assert.deepEqual(next.ratings,[])
 assert.equal(JSON.stringify(next).includes('Ramboutan'),false)
 assert.equal(JSON.stringify(next).includes(players[0].secret),false)
 const a=moments(first,next,r.start+1020)
 assert.equal(a.length,1)
 assert.equal(a[0].playerId,players[0].id)
 assert.equal(a[0].until,r.start+1020+2010)
 assert.equal(playPose(out,a[0]),'wow')
 assert.equal(focusMoment(a,players[1].id),undefined)
 for(const old of [null,next,{...first,round:0},{...first,phase:'lobby'},{...first,me:'nouveau'}]){
   assert.deepEqual(moments(old,next,r.start+1020),[])
 }
 assert.deepEqual(moments(next,rival(6,1300),r.start+1300),[])
 assert.deepEqual(moments(first,next,r.start+325+signalLife),[])
 assert.equal(rival(9,3400).players[0].signal,undefined)
 act(0,'answer','MotCompètementInventé',3500)
 const refused=rival(10,3520)
 assert.equal(JSON.stringify(refused).includes('MotCompètementInventé'),false)
 assert.equal(refused.players[0].signal.kind,'wrong')
 assert.equal(refused.players[0].attempts,0)
 assert.equal(moments(next,refused,r.start+3520)[0].kind,'wrong')
})
test('une répétition ou une ambiguïté ne casse pas la série, une erreur la remet à zéro',()=>{
 const {r,players,act}=salon()
 act(0,'choose','femmes');act(0,'start')
 const p=players[0]
 const answer=word=>{act(0,'answer',word);return p.signal.kind}
 assert.equal(answer(ten[0]),'correct')
 const initial=p.signal.at
 assert.equal(answer('Dupont'),'unsure')
 assert.ok(p.signal.at>initial)
 assert.equal(answer('Marie Curie'),'unsure')
 assert.equal(p.attempts,1)
 assert.equal(answer(ten[1]),'correct')
 assert.equal(answer(ten[2]),'streak')
 assert.equal(answer('qzjsoq'),'wrong')
 assert.equal(p.streak,0)
 assert.equal(answer(ten[3]),'correct')
 const cmd={action:'answer',value:ten[4],round:1,requestId:'essai'}
 apply(r,p,cmd,r.start+600)
 const marker=p.signal
 apply(r,p,cmd,r.start+800)
 assert.equal(p.signal,marker)
 assert.equal(p.streak,2)
 assert.equal(p.answers.length,5)
 assert.equal(success(8,0,2,8),'rare')
 assert.equal(success(9,0,0,9),'last')
 assert.equal(success(9,0,3,9),'jackpot')
 assert.equal(success(10,1,3,10),'win')
 assert.equal(success(10,2,3,10),'finish')
})
test('le premier conserve son trophée, les autres peuvent finir et les spectateurs restent neutres',()=>{
 const {r,players,act}=salon(3)
 act(0,'choose','femmes');act(0,'start')
 const visitor=admit(r,{name:'Public',character:'mochi'},r.start)
 for(const word of ten)act(1,'answer',word)
 assert.equal(r.phase,'playing')
 assert.equal(players[1].signal.kind,'win')
 act(1,'vote','yes')
 assert.equal(players[1].signal.kind,'vote')
 assert.equal(playPose(players[1],players[1].signal),'win')
 for(const word of ten)act(2,'answer',word)
 assert.equal(players[2].signal.kind,'finish')
 assert.equal(playPose(players[2],players[2].signal),'yes')
 act(0,'quit')
 assert.equal(r.phase,'results')
 const final=p=>view(r,p,r.start+550,28)
 assert.deepEqual([...players,visitor].map(p=>finale(final(p))),['defeat','champion','defeat','champion'])
 assert.deepEqual(final(players[0]).players.map(p=>resultPose(p,true)),['sad','win','sad',undefined])
 assert.ok(final(players[0]).players.every(p=>!p.signal))
 act(0,'start')
 assert.ok(r.players.every(p=>p.signal===undefined&&p.streak===0))
})
test('abandon ou vote majoritaire sans gagnant, pas de fausse victoire',()=>{
 const {r,players,act}=salon(3)
 act(0,'start')
 act(2,'quit')
 assert.equal(players[2].signal.kind,'giveup')
 assert.equal(playPose(players[2]),'sad')
 act(2,'vote','yes')
 act(0,'vote','yes')
 const result=view(r,players[0],r.start+510,6)
 assert.equal(result.phase,'results')
 assert.equal(finale(result),'cut')
 assert.ok(result.passed)
 assert.deepEqual(result.players.map(p=>resultPose(p,false)),['think','think','sad'])
})
test('verdict du buzzer, réponse en attente et validations successives',()=>{
  for(const kind of ['correct','streak','last','rare','jackpot','win','finish'])assert.equal(verdict(kind),'green')
  for(const kind of ['wrong','unsure'])assert.equal(verdict(kind),'red')
  for(const kind of ['vote','giveup',undefined])assert.equal(verdict(kind),undefined)
  const old={kind:'wrong',at:201},valid={kind:'rare',at:219},attempt={id:5,since:201,pending:true}
  const waiting=press(old,attempt)
  assert.equal(waiting.light,undefined)
  assert.equal(press(valid,attempt).key,waiting.key)
  assert.equal(press(valid,{...attempt,pending:false}).light,'green')
  assert.equal(press(old,{...attempt,pending:false}),undefined)
  assert.notEqual(press(old).key,press({...old,at:202}).key)
  assert.equal(press({kind:'giveup',at:302}),undefined)
  assert.equal(press({kind:'vote',at:303}),undefined)
})
test('frappe, butée, rebond et feu de validation partagent la même horloge',()=>{
  const all=Array.from({length:1350},(_,t)=>movement(t,29))
  assert.deepEqual([...new Set(all.map(m=>m.frame))],[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,0])
  assert.equal(all.slice(0,contactMs).some(m=>m.down||m.on),false)
  assert.deepEqual(all[contactMs],{frame:8,on:true,down:true})
  assert.deepEqual(all[contactMs+holdMs],{frame:9,on:true,down:false})
  assert.deepEqual(all[contactMs+holdMs+releaseMs],{frame:0,on:true,down:false})
  assert.equal(all[contactMs+lampMs].on,false)
  assert.deepEqual(movement(2400),{frame:8,on:false,down:true})
  assert.deepEqual(movement(2400,2400),{frame:8,on:true,down:true})
  assert.deepEqual(movement(2400+holdMs,2400),{frame:9,on:true,down:false})
  assert.equal(movement(60,25,true).frame,0)
  assert.equal(movement(contactMs,25,true).frame,8)
  assert.equal(movement(contactMs+holdMs,25,true).frame,0)
  assert.ok(closingMs>contactMs+holdMs+releaseMs)
})
test('deux appuis rapides sur un pupitre et un appui simultané sur un autre, sans divulguer les mots',()=>{
  const {r,players,act}=salon(3)
  act(0,'choose','pays');act(0,'start')
  const before=view(r,players[2],r.start,2)
  act(0,'answer','MotIntrouvable',100)
  act(1,'answer','Canada',165)
  act(0,'answer','France',480)
  const now=r.start+682
  const next=view(r,players[2],now,5)
  for(const word of ['France','Canada','MotIntrouvable'])assert.equal(JSON.stringify(next).includes(word),false)
  assert.equal(view(r,players[0],now,5).players[0].trail,undefined)
  const cues=moments(before,next,now)
  assert.deepEqual(cues.map(c=>verdict(c.kind)),['red','green','green'])
  const q=queueMoments([],cues,players[2].id,now)
  const litAt=t=>q.filter(c=>c.from<=t&&t<c.until).map(c=>verdict(c.kind))
  assert.deepEqual(litAt(now),['red','green'])
  assert.deepEqual(litAt(now+650),['green','green'])
  assert.equal(q[0].until,q[1].from)
  assert.equal(q[0].from,q[2].from)
  assert.ok(q[0].until-q[0].from>=contactMs+holdMs)
  assert.deepEqual(moments(next,view(r,players[2],now+50,6),now+50),[])
  assert.deepEqual(moments(null,next,now),[])
  assert.deepEqual(moments(before,next,now+signalLife),[])
  act(0,'answer','France',725)
  const again=moments(next,view(r,players[2],now+100,7),now+100)
  assert.deepEqual(again.map(c=>c.kind),['unsure'])
  const last=queueMoments(q,again,players[2].id,now+100)
  assert.ok(last.at(-1).from>q[1].from)
  assert.deepEqual(q[0],{...cues[0],from:now,until:q[1].from})
  for(let i=0;i<9;i++)act(0,'answer','Canada',800+i)
  const view2=view(r,players[2],now+400,22)
  assert.equal(view2.players[0].trail.length,3)
  assert.equal(view(r,players[2],now+signalLife+400,23).players[0].trail,undefined)
  act(0,'quit');act(1,'quit');act(2,'quit')
  assert.ok(view(r,players[2],now+550,26).players.every(p=>!p.trail))
  act(0,'start')
  assert.ok(r.players.every(p=>!p.trail))
})
test('un dernier appui avant le classement en solo ou en duel, uniquement pour une nouvelle arrivée',()=>{
  for(const n of [1,2]){
    const {r,players,act}=salon(n)
    act(0,'choose','femmes');act(0,'start')
    for(let i=0;i<n;i++)ten.slice(0,9).forEach((word,k)=>act(i,'answer',word,(k+1)*435))
    if(n===2)act(0,'answer',ten[9],4200)
    const before=view(r,players[0],r.start+4350,23)
    act(n-1,'answer',ten[9],4670)
    const now=r.start+4850
    const next=view(r,players[0],now,24)
    assert.equal(next.phase,'results')
    assert.equal(next.players.at(-1).elapsed,4670)
    const last=lastPresses(before,next,now)
    assert.deepEqual(last,[{kind:n===1?'win':'finish',playerId:players[n-1].id,at:r.start+4670,until:now+closingMs}])
    assert.equal(verdict(last[0].kind),'green')
    assert.deepEqual(lastPresses(null,next,now),[])
    assert.deepEqual(lastPresses(next,next,now),[])
    assert.deepEqual(lastPresses({...before,round:0},next,now),[])
    assert.deepEqual(lastPresses(before,next,now+signalLife),[])
  }
  const {r,act,players}=salon(1)
  act(0,'start')
  const before=view(r,players[0],r.start,2)
  act(0,'quit')
  assert.deepEqual(lastPresses(before,view(r,players[0],r.stop,3),r.stop),[])
})
test('bouton 3D, course de la paume et couleur du liseré des douze pupitres',async()=>{
  const {default:sharp}=await import('sharp')
  const pic=id=>sharp(readFileSync(new URL('../public/buzzer/'+id+'.webp',import.meta.url)))
  const heights={}
  for(const color of ['aqua','rose','green','red']){
    for(const pos of ['up','down']){
      const id=pos+'-'+color
      const {data,info}=await pic(id).raw().toBuffer({resolveWithObject:true})
      assert.deepEqual([info.width,info.height,info.channels],[840,464,4],id)
      const pixel=(x,y)=>(y*info.width+x)*4
      const rail=pixel(420,151)
      if(color==='red')assert.ok(data[rail]>data[rail+1]+95,id)
      if(color==='green')assert.ok(data[rail+1]>data[rail]+95,id)
      let y=0
      while(y<info.height&&data[pixel(584,y)+3]<200)y++
      assert.ok(Math.abs(y-(pos==='up'?16:44))<=2,id)
      // Le pupitre commence à 83 % du carré du portrait.
      heights[pos]=(.83+y/info.width)*512-256
    }
  }
  for(const {id} of cast){
    const {data,info}=await pic(id).raw().toBuffer({resolveWithObject:true})
    assert.deepEqual([info.width,info.height,info.channels],[4096,256,4],id)
    const reach=frame=>{
      let bottom=-1
      for(let x=81;x<=120;x++)for(let y=0;y<256;y++)
        if(data[(y*info.width+x+(frame-1)*256)*4+3]>100)bottom=Math.max(bottom,y)
      return bottom
    }
    assert.ok(reach(5)>0&&reach(5)<heights.up-38,id+' élan')
    assert.ok(Math.abs(reach(7)-heights.up)<22,id+' effleurement')
    assert.ok(Math.abs(reach(8)-heights.down)<22,id+' butée')
    assert.ok(Math.abs((reach(8)-reach(7))-(heights.down-heights.up))<5,id+' course')
    assert.ok(reach(11)<heights.up-12,id+' retour')
  }
})
test('les six réactions en gros plan tiennent sur une texture de 1 600 pixels de côté',async()=>{
  const {default:sharp}=await import('sharp')
  for(const {id} of cast)for(const kind of ['yes','wrong','think','wow','win','sad']){
    const url=new URL('../public/cast/close/'+id+'/'+kind+'.webp',import.meta.url)
    const bytes=readFileSync(url)
    const meta=await sharp(bytes).metadata()
    const rows=['yes','wrong','think'].includes(kind)?3:4
    assert.deepEqual([meta.format,meta.width,meta.height,meta.hasAlpha],['webp',1600,rows*400,true],id+' '+kind)
    assert.ok(bytes.length<600*1024,id)
  }
})
