import { emptyTotals, GOAL, MAX, bonus, valueOf, rarities, theme, themes } from './themes.ts'
import type { Action, Feedback, Participant, Rating, View, OpenRoom, RoomMode } from './themes.ts'
import { rate, type Prepared } from './rarity.ts'
import { lookup, examples } from './validation.ts'
import { cast, castIndex } from './cast.ts'
import { nickname } from './nickname.ts'
import { signalLife, success, type SignalKind } from './show.ts'

export class RuleError extends Error {
  gone:boolean
  taken?:number[]
  constructor(message:string, gone=false, taken?:number[]) { super(message); this.gone=gone; this.taken=taken }
}
type Player = Omit<Participant,'connected'|'points'|'count'|'speed'> & { secret:string, seen:number, left:boolean, last:string, streak?:number }
export type Room = Pick<View,'code'|'host'|'phase'|'selection'|'topic'|'round'|'start'|'stop'|'passed'> & {
  used:string[], players:Player[], samples:string[], roster?:boolean, ratings?:Rating[], mode?:RoomMode
}
export type Command = {action:Action, name?:string, value?:string, round?:number, requestId?:string, avatar?:number, character?:string, mode?:RoomMode, fromList?:boolean}
export const presenceMs=45000
const isHere = (p:Player,now:number) => !p.left && now-p.seen<presenceMs
const fresh = () => ({ status:'waiting' as const, rank:0, answers:[] as string[], elapsed:0, attempts:0, vote:false, last:'', signal:undefined, trail:undefined, streak:0 })
function react(p:Player,now:number,kind:SignalKind,tier?:Rating['tier']){
  // Limite stricte pour les réponses arrivées entre deux sondages.
  // Les votes n'ont pas besoin d'être rejoués.
  const trail=p.trail??[]
  if(p.signal&&p.signal.kind!=='vote'&&p.signal.kind!=='giveup')trail.push(p.signal)
  p.trail=trail.filter(s=>now-s.at<signalLife).slice(-3)
  p.signal={kind,at:Math.max(now,(p.signal?.at??0)+1),tier}
}
export function create(code:string,mode:RoomMode='private'):Room {
  if(mode!=='open'&&mode!=='private'&&mode!=='solo')throw new RuleError('Mode de jeu inconnu.')
  return {code,mode,players:[],host:'',phase:'lobby',round:0,topic:'',selection:'random',start:0,stop:0,passed:false,used:[],samples:[],roster:true}
}

// Une partie solo commence dès le choix du thème, sans passage par le salon.
// L'hôte et le décompte sont enregistrés en une seule création.
export function openGame(code:string,cmd:Command,now:number){
  const room=create(code,cmd.mode)
  const player=admit(room,cmd,now)
  if(room.mode==='solo'){
    apply(room,player,{action:'choose',value:cmd.value??'random',round:0},now)
    apply(room,player,{action:'start',round:0},now)
  }
  return {room,player}
}

function availability(r:Room,now:number){
  const present=r.players.filter(p=>isHere(p,now))
  const seats=r.players.filter(p=>!p.left)
  const full=present.length>=MAX||seats.length>=cast.length||r.players.length>=24
  return {present,seats,full}
}

// La liste publique est une projection explicite. Aucun état de joueur,
// mot, identifiant de session ou jeton ne sort du serveur avec cette liste.
export function publicListing(r:Room,now:number):OpenRoom|undefined{
  if(r.mode!=='open')return
  const {present,full}=availability(r,now)
  if(full||!present.length)return
  const host=present.find(p=>p.id===r.host)??present[0]
  return {code:r.code,name:host.name,avatar:host.avatar,count:present.length,phase:r.phase,
    topic:r.phase==='playing'?r.topic:r.selection}
}
function reserve(id:unknown, others:Player[]) {
  const index=castIndex(id)
  if(index<0)throw new RuleError('Choisis un alien dans la liste.')
  const taken=others.map(p=>p.avatar)
  if(taken.includes(index))throw new RuleError(cast[index].name+' est déjà pris. Choisis un autre alien.',false,taken)
  return index
}
export function admit(r:Room,cmd:Command,now:number){
  const {name,error}=nickname(cmd.name)
  if(error)throw new RuleError(error)
  const {present,seats,full}=availability(r,now)
  const creating=cmd.action==='create'&&!r.host&&!r.players.length
  if(!creating){
    if(r.mode==='solo')throw new RuleError('Cette partie se joue en solo.')
    if((cmd.fromList&&r.mode!=='open')||(r.mode==='open'&&!present.length))
      throw new RuleError('Ce salon n’est plus disponible.')
  }
  if(full)throw new RuleError('Ce salon est complet.')
  if(seats.some(p=>!name.localeCompare(p.name,'fr',{sensitivity:'base'})))
    throw new RuleError('Ce pseudo est déjà pris dans le salon.')
  // Les anciens onglets envoyaient une graine numérique au lieu d’un identifiant.
  const avatar = cmd.character!==undefined
    ? reserve(cmd.character,seats)
    : cast.findIndex((_,i)=>!seats.some(p=>p.avatar===i))
  const p:Player = { ...fresh(), name, avatar, id:crypto.randomUUID().slice(0,12), secret:crypto.randomUUID(), total:emptyTotals(), seen:now, left:false }
  r.players.push(p)
  if(!present.length) r.host=p.id
  return p
}
function votes(r:Room,now:number){
  const eligible = r.players.filter(p=>isHere(p,now)&&p.status!=='waiting')
  return { votes:eligible.filter(p=>p.vote).length, needed:Math.floor(eligible.length/2)+1 }
}
function stop(p:Player, r:Room, now:number, state:Player['status']){
  if(p.status!=='playing')return
  p.status=state
  p.elapsed=Math.max(0,now-r.start)
}
// Preserve the original scoring of rounds already running when the update ships.
function speed(r:Room,p:Player) {
  return r.ratings?bonus(p.rank):p.rank?55-5*p.rank:0
}
function score(r:Room,p:Player) {
  return p.answers.reduce((n,a)=>n+valueOf(r.ratings?.find(item=>item.answer===a)),speed(r,p))
}
function end(r:Room,now:number){
  if(r.phase!=='playing') return
  const v=votes(r,now)
  r.passed=v.votes>=v.needed
  if(!r.passed && r.players.some(p=>p.status==='playing')) return
  for(const p of r.players){
    if(p.status==='waiting')continue
    stop(p,r,now,'passed')
    const t=p.total
    t.rounds++
    const earned=score(r,p)
    t.score+=earned
    t.rarityPoints=(t.rarityPoints??0)+earned-speed(r,p)-10*p.answers.length
    t.valid+=p.answers.length
    t.attempts+=p.attempts
    t.ms+=p.elapsed
    if(p.rank===1)t.wins++
    if(p.rank){
      t.finished++
      if(!t.best||p.elapsed<t.best)t.best=p.elapsed
    }
  }
  r.phase='results'
  r.selection='random'
  r.stop=now
  r.samples=examples(r.topic,r.players.flatMap(p=>p.answers))
}
export function refresh(r:Room,now:number){
  if(!r.roster){
    for(const p of r.players)p.avatar%=10
    r.roster=true
  }
  const here=r.players.filter(p=>isHere(p,now))
  if(here.length&&!here.some(p=>p.id===r.host))r.host=here[0].id
  for(const p of r.players) if(p.status==='playing'&&!isHere(p,now))stop(p,r,Math.min(now,p.seen+presenceMs),'left')
  r.players=r.players.filter(p=>p.status!=='waiting'||(!p.left&&now-p.seen<120000))
  end(r,now)
}
function nextTopic(r:Room){
  if(r.selection!=='random')return r.selection
  let choices=themes.filter(t=>!r.used.includes(t.id))
  if(!choices.length){
    r.used=[]
    choices=themes.filter(t=>t.id!==r.topic)
  }
  return choices[Math.floor(Math.random()*choices.length)].id
}
export function apply(r:Room, p:Player, cmd:Command, now:number, prepared?:Prepared):Feedback|undefined {
  const { action, value='', requestId='' }=cmd
  if(action==='poll')return
  if(action==='leave'){
    stop(p,r,now,'left')
    p.left=true
    refresh(r,now)
    return
  }
  if(cmd.round!==r.round)throw new RuleError('La manche a changé.')
  if(action==='character'){
    if(r.phase==='playing')throw new RuleError('Tu pourras changer d’alien entre deux manches.')
    p.avatar=reserve(value,r.players.filter(m=>m.id!==p.id&&!m.left))
    return
  }
  if(action==='choose'||action==='start'){
    if(r.host!==p.id)throw new RuleError('Seul l’hôte peut choisir et lancer la manche.')
    if(r.phase==='playing')throw new RuleError('La manche est en cours.')
    if(action==='choose'){
      if(value!=='random'&&!theme(value))throw new RuleError('Thème inconnu.')
      r.selection=value
      return
    }
    r.topic=nextTopic(r)
    if(!r.used.includes(r.topic))r.used.push(r.topic)
    r.players=r.players.filter(m=>isHere(m,now))
    for(const m of r.players)Object.assign(m,fresh(),{status:'playing'})
    r.phase='playing'
    r.round++
    r.start=now+3500
    r.stop=0
    r.samples=[]
    r.ratings=[]
    r.passed=false
    return
  }
  if(r.phase!=='playing'||p.status==='waiting')throw new RuleError('Attends la prochaine manche.')
  if(now<r.start)throw new RuleError('Le décompte est en cours.')
  if(action==='vote'){
    if(value==='yes'&&!p.vote)react(p,now,'vote')
    p.vote=value==='yes'
    end(r,now)
    return
  }
  if(p.status!=='playing')throw new RuleError('Tu as déjà terminé cette manche.')
  if(action==='quit'){
    react(p,now,'giveup')
    stop(p,r,now,'gaveup')
    end(r,now)
    return
  }
  if(action!=='answer'||typeof value!=='string'||value.length>90||!value.trim())throw new RuleError('Saisis une réponse.')
  if(requestId&&p.last===requestId)return
  p.last=requestId.slice(0,60)
  const match=prepared?prepared.match:lookup(r.topic,value)
  if(match===null||match&&p.answers.includes(match)){
    react(p,now,'unsure')
    return match===null
      ? {kind:'ambiguous',message:'Plusieurs possibilités. Précise ta réponse.'}
      : {kind:'twice',message:match+' est déjà dans ta liste.'}
  }
  p.attempts++
  if(!match){
    p.streak=0
    react(p,now,'wrong')
    return {kind:'wrong',message:'Réponse absente de la liste. Essaie encore !'}
  }
  let rating=r.ratings?.find(a=>a.answer===match)
  if(r.ratings&&!rating){
    rating=rate(r.topic,match,prepared?.previous,prepared?.plays)
    r.ratings.push(rating)
  }
  p.answers.push(match)
  p.streak=(p.streak??0)+1
  if(p.answers.length===GOAL){
    p.rank=1+r.players.filter(m=>m.rank>0).length
    stop(p,r,now,'done')
    end(r,now)
  }
  react(p,now,success(p.answers.length,p.rank,rating?.tier??0,p.streak),rating?.tier??0)
  const detail=rating?' · '+rarities[rating.tier]+(rating.previous===0?' (estimation)':''):''
  return {kind:'ok',message:match+detail+' · +'+valueOf(rating)+' pts'}
}
export function view(r:Room,p:Player,now:number,version:number):View {
  const {code,host,phase,selection,topic,round,start,stop,samples,passed}=r
  return {code,mode:r.mode??'private',host,phase,selection,topic,round,start,stop,samples,passed,version,me:p.id,...votes(r,now),
    taken:r.players.filter(m=>!m.left&&m.id!==p.id).map(m=>m.avatar),
    ratings:(r.ratings??[]).filter(a=>phase==='results'||p.answers.includes(a.answer)),
    players:r.players.map(m=>({
      id:m.id,name:m.name,avatar:m.avatar,status:m.status,rank:m.rank,count:m.answers.length,
      signal:phase==='playing'&&m.signal&&now-m.signal.at<signalLife?m.signal:undefined,
      trail:m.id!==p.id&&phase==='playing'&&m.trail?.length&&now-m.trail[m.trail.length-1].at<signalLife?
        m.trail.filter(s=>now-s.at<signalLife):undefined,
      answers:m.id===p.id||phase==='results'?m.answers:[],
      attempts:m.id===p.id||phase==='results'?m.attempts:0,elapsed:m.elapsed,
      connected:isHere(m,now),vote:m.vote,total:m.total,points:score(r,m),speed:speed(r,m)
    }))}
}
