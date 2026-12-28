import {GOAL, type Participant, type Tier, type View} from './themes.ts'

// Seul le dernier geste de chaque candidat circule. Aucun texte soumis ni
// identifiant de requête dans ce signal, même pour les réponses refusées.
export type SignalKind = 'correct'|'streak'|'last'|'rare'|'jackpot'|'wrong'|'unsure'|'win'|'finish'|'giveup'|'vote'
export type Signal = {kind:SignalKind,at:number,tier?:Tier}
export type Expression = 'yes'|'wrong'|'think'|'wow'|'win'|'sad'
export type Moment = Signal & {playerId:string,until:number}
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
    const signal=p.signal
    if(!signal||now-signal.at>=signalLife||signal.at<next.start)return []
    const before=previous.players.find(o=>o.id===p.id)?.signal
    if(before&&before.at>=signal.at)return []
    const ms=signal.kind==='win'?2750:signal.kind==='jackpot'?2010:
      ['last','streak','rare','finish','giveup'].includes(signal.kind)?1520:1160
    return [{...signal,playerId:p.id,until:now+ms}]
  })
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
  if(player.rank===1)return 'win'
  if(cue)return expressions[cue.kind]
  if(player.status==='gaveup')return 'sad'
}
