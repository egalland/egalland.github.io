import {roundId,signalLife,type Moment,type SignalKind} from './show.ts'
import {GOAL,type View} from './themes.ts'

export type Lamp='green'|'red'
export type Attempt={id:number,since:number,pending:boolean}

export function verdict(kind?:SignalKind):Lamp|undefined {
  switch(kind){
    case 'correct':case 'streak':case 'last':case 'rare':case 'jackpot':case 'finish':case 'win':return 'green'
    case 'wrong':case 'unsure':return 'red'
  }
}

// Le geste local commence à la validation. Le signal du serveur apporte la
// couleur au geste déjà engagé, même si le poll arrive avant la réponse HTTP.
export function press(cue?:Pick<Moment,'kind'|'at'>,attempt?:Attempt){
  const fresh=!!cue&&(!attempt||cue.at>attempt.since)
  const light=fresh?verdict(cue.kind):undefined
  if(!light&&!attempt?.pending)return
  return {key:attempt?'local'+attempt.id:'signal'+cue!.at,light}
}

export const contactMs=224
export const holdMs=185
export const releaseMs=288
export const lampMs=1060
export const closingMs=990

// 7 images d'élan, la huitième en butée, 8 images de retour.
// Un réseau lent laisse le bouton enfoncé, de couleur neutre.
export function movement(age:number,confirmed=Infinity,reduced=false){
  const lit=Math.max(contactMs,confirmed)
  const lift=lit+holdMs
  const on=age>=lit&&age<lit+lampMs
  let frame=0
  if(age<contactMs)frame=reduced?0:1+Math.floor(Math.max(0,age)*7/contactMs)
  else if(age<lift)frame=8
  else if(!reduced&&age<lift+releaseMs)frame=9+Math.floor((age-lift)*8/releaseMs)
  return {frame,on,down:frame===8}
}

// À la dernière validation, le serveur passe directement aux résultats.
// Retrouver les arrivées depuis les chronos officiels évite de rejouer le
// premier gagnant, de rallonger une partie ou d'envoyer un mot supplémentaire.
export function lastPresses(before:View|null,next:View,now:number):Moment[]{
  if(!before||before.phase!=='playing'||next.phase!=='results'||
     roundId(before)!==roundId(next)||next.version<=before.version)return []
  return next.players.flatMap(p=>{
    if(!p.rank||p.count!==GOAL)return []
    const previous=before.players.find(o=>o.id===p.id)
    const at=next.start+p.elapsed
    if(!previous||previous.status!=='playing'||previous.count===GOAL||now-at>=signalLife)return []
    const surprise=next.ratings.some(r=>r.answer===p.answers.at(-1)&&r.tier===3)
    return [{kind:p.rank===1?'win' as const:'finish' as const,at,playerId:p.id,until:now+closingMs,
      ...(surprise?{tier:3 as const}:{})}]
  })
}
