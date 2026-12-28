import {GOAL, type Participant, type Tier, type View} from './themes.ts'

// Les gestes éphémères envoyés aux autres joueurs ne contiennent ni mot
// ni identifiant de requête, même pour les réponses refusées.
export type SignalKind = 'correct'|'streak'|'last'|'rare'|'jackpot'|'wrong'|'unsure'|'win'|'finish'|'giveup'|'vote'
export type Signal = {kind:SignalKind,at:number,tier?:Tier}
export type Expression = 'yes'|'wrong'|'think'|'wow'|'win'|'sad'
export type Moment = Signal & {playerId:string,from?:number,until:number}
export const signalLife=2600

export const expressions: Record<SignalKind,Expression> = {
  correct:'yes',streak:'yes',last:'yes',rare:'wow',jackpot:'wow',wrong:'wrong',
  unsure:'think',win:'win',finish:'yes',giveup:'sad',vote:'think'
}
export function success(count:number,rank:number,tier:Tier,streak:number): SignalKind {
  if(rank)return rank===1?'win':'finish'
  if(tier===3)return 'jackpot'
  if(tier===2)return 'rare'
  if(count===GOAL-1)return 'last'
  if(streak===3||streak===5||streak===8)return 'streak'
  return 'correct'
}

export function remaining(start:number,now:number) {
  return Math.min(3,Math.max(0,Math.ceil((start-now)/1000)))
}

export function time(ms:number,decimal=false){
  const tenths=Math.floor(Math.max(ms,0)/100)
  return [Math.floor(tenths/600),Math.floor(tenths/10)%60].map(n=>String(n).padStart(2,'0')).join(':')+(decimal?','+tenths%10:'')
}

export function roundId(room:View) {
  return room.code+'-'+room.me+'-'+room.round
}

// L'heure de réception sert à jouer le geste en entier malgré la seconde de
// décalage possible entre deux joueurs. Une actualisation ne le relance pas.
export function moments(previous:View|null,next:View,now:number): Moment[] {
  if(!previous||next.phase!=='playing'||previous.phase!=='playing'||
     roundId(previous)!==roundId(next)||next.version<=previous.version)return []
  return next.players.flatMap(p=>{
    if(!p.signal)return []
    const before=previous.players.find(o=>o.id===p.id)?.signal
    return [...(p.trail??[]),p.signal].flatMap(signal=>{
      if(now-signal.at>=signalLife||signal.at<next.start||before&&before.at>=signal.at)return []
      const ms=signal.kind==='win'?2750:signal.kind==='jackpot'?2010:
        ['last','streak','rare','finish','giveup'].includes(signal.kind)?1640:signal.kind==='vote'?1160:1450
      return [{...signal,playerId:p.id,until:now+ms}]
    })
  })
}

// Une piste par pupitre. Les gestes simultanés restent simultanés. Seules
// les frappes rapprochées du même adversaire sont espacées, sans bloquer
// sa progression ni la saisie locale. En cas de rafale on privilégie la fin.
export function queueMoments(active:Moment[],next:Moment[],me:string,now:number){
  const gap=525
  const queue=active.filter(c=>c.until>now).map(c=>({...c}))
  for(const cue of next){
    const previous=queue.filter(c=>c.playerId===cue.playerId).at(-1)
    const from=cue.playerId===me||!previous?now:
      Math.min(now+3*gap,Math.max(now,(previous.from??now)+gap))
    if(previous)previous.until=Math.min(from,previous.until)
    queue.push({...cue,from,until:cue.until+from-now})
  }
  return queue.filter(c=>c.until>Math.max(c.from??0,now))
}
export function focusMoment(active:Moment[],me:string) {
  return active.find(c=>c.playerId===me)??active.find(c=>c.kind==='win')
}

export function finale(room:View) {
  const winner=room.players.find(p=>p.rank===1)
  if(!winner)return 'cut'
  const me=room.players.find(p=>p.id===room.me)
  return me&&me.status!=='waiting'&&me.id!==winner.id?'defeat':'champion'
}

// La manche n’a de vainqueur que si quelqu’un a complété sa liste.
export function resultPose(player:Participant,hasWinner:boolean):Expression|undefined {
  if(player.status==='waiting')return
  if(player.rank===1)return 'win'
  if(hasWinner||player.status==='gaveup')return 'sad'
  return 'think'
}
export function playPose(player:Participant,cue?:Signal):Expression|undefined {
  if(player.rank===1&&(!cue||cue.kind==='vote'))return 'win'
  if(cue)return expressions[cue.kind]
  if(player.status==='gaveup')return 'sad'
}
