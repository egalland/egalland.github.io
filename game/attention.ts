import {contactMs,holdMs,releaseMs,press,verdict,type Attempt} from './buzzer.ts'
import type {Moment,Signal} from './show.ts'

export const directions=['e','se','s','sw','w','nw','n','ne'] as const
export type Direction=typeof directions[number]
export type Mood='watch'|'approve'|'laugh'|'shock'
export type Gaze={axis:Direction,close:boolean}
export type Focus={source:string,key:string,mood?:Mood,from?:number}
export type Observer=Gaze&{key:string,mood?:Mood,delay:number,late?:number}
type Position={x:number,y:number,right:boolean,width:number}

// La caméra du pupitre rose inverse déjà la figurine. Les accessoires et
// le bras conservent leur côté quand la tête pivote vers un voisin.
export function bearing(eye:Position,target:Pick<Position,'x'|'y'>):Gaze{
  const x=(target.x-eye.x)*(eye.right?-1:1)
  const y=target.y-eye.y
  const side=x<0?'w':'e',row=y<0?'n':'s'
  const axis:Direction=Math.abs(y)<Math.abs(x)*.20?side:
    Math.abs(x)<Math.abs(y)*.29?row:`${row}${side}`
  return {axis,close:axis==='e'&&eye.width>231}
}

export function response(cue:Signal):Mood|undefined{
  if(!verdict(cue.kind))return
  if(cue.kind==='unsure')return 'watch'
  if(cue.kind==='wrong')return 'laugh'
  if(cue.kind==='jackpot'||cue.tier===3)return 'shock'
  return 'approve'
}

const importance={watch:0,approve:1,laugh:2,shock:3}
export function attention(live:Moment[],me:string,attempt:Attempt|undefined,clock:number):Focus|undefined{
  const own=live.find(c=>c.playerId===me)
  const local=press(own,attempt)
  // Seul le regard démarre avant le retour du serveur.
  if(local&&!local.light)return {source:me,key:local.key}
  const playing=live.filter(c=>verdict(c.kind)&&c.until>clock&&(c.from??clock)<=clock&&
    (c.playerId!==me||!attempt||c.at>attempt.since))
  const last=Math.max(...playing.map(c=>c.from??clock))
  // Deux signaux d'un même relevé peuvent être simultanés. Le plus
  // expressif attire le regard. Un geste passé ne le reprend jamais.
  const options=playing.filter(c=>(c.from??clock)>=last-230)
  const target=options.sort((a,b)=>importance[response(b)!]-importance[response(a)!]||
    b.at-a.at||a.playerId.localeCompare(b.playerId))[0]
  if(!target||target.from!==undefined&&clock-target.from>=1640)return
  const key=target.playerId===me&&local?local.key:target.playerId+'-'+target.at
  return {source:target.playerId,key,mood:response(target),from:target.from}
}

export function observes(focus:Focus|undefined,id:string,own:Moment|undefined,clock:number){
  if(!focus||id===focus.source)return false
  if(!own)return true
  if(own.kind==='win'||own.kind==='giveup'||own.kind==='vote')return false
  const age=clock-(own.from??clock)
  if(age<contactMs+holdMs+releaseMs+80)return false
  // Une réaction peut succéder à sa propre frappe, jamais la recouvrir.
  return focus.from===undefined||focus.from>(own.from??clock)+350
}

const sequences:Record<Mood,number[]>={
  watch:[4,4,4,4,4,4,4],
  approve:[4,5,6,6,7,4,4,5,7,4,4,4],
  laugh:[8,9,10,11,13,12,10,9,10,12,13,11,10,9,11,12,11,10,8],
  shock:[14,15,16,17,17,18,19,19,19,18,18,19,19,19,19,19,18,18,19,19,16,15,14]
}
const lookBack=[4,3,2,1,0]

// L'horloge de l'appui détermine le premier instant où l'on peut connaître
// la couleur. Le regard attend si la réponse du réseau arrive en retard.
export function observerFrame(age:number,confirmed:number,mood:Mood|undefined,delay:number,still=false){
  const turn=age-delay
  const time=turn-Math.max(contactMs,confirmed)-51
  if(turn<0)return -1
  if(!mood||time<0)return still?4:Math.min(4,Math.floor(turn/44))
  const track=sequences[mood]
  const index=Math.floor(time/45)
  if(index>=track.length+lookBack.length)return -1
  if(still)return mood==='laugh'?12:mood==='shock'?18:4
  return track[index]??lookBack[index-track.length]
}
