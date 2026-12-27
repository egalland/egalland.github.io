import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {cast,castIndex} from '../game/cast.ts'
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
test('douze candidats avec leurs rendus et deux pupitres en WebP',()=>{
 assert.equal(cast.length,12)
 assert.equal(new Set(cast.map(c=>c.id)).size,12)
 assert.equal(new Set(cast.map(c=>c.name)).size,12)
 for(const name of [...cast.map(c=>c.id),'aqua','rose']){
   const bytes=readFileSync(new URL('../public/cast/'+name+'.webp',import.meta.url))
   assert.equal(bytes.toString('ascii',8,12),'WEBP')
   assert.equal(bytes.readUInt32LE(4)+8,bytes.length)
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
 assert.deepEqual(out.players.map(p=>p.points),[145,150])
 assert.deepEqual(out.players.map(p=>p.elapsed/p.count),[2000,1000])
 assert.equal(out.players[1].answers.length,10)
 assert.equal(players[1].total.wins,1)
 assert.equal(r.selection,'random')
 act(0,'start')
 assert.notEqual(r.topic,'femmes')
 act(0,'quit');act(1,'quit')
 assert.equal(players[1].total.rounds,2)
 assert.equal(players[1].total.score,150)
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
