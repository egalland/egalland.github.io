import type { Command, Room } from './engine.ts'
import type { Prepared } from './rarity.ts'
import { lookup } from './validation.ts'

// The empty key counts one participation per player with at least one valid answer.
type Count = {answer:string, uses:number}
export async function prepareAnswer(db:D1Database,r:Room,cmd:Command):Promise<Prepared|undefined> {
  if(cmd.action!=='answer'||r.phase!=='playing'||typeof cmd.value!=='string'||cmd.value.length>90)return
  const match=lookup(r.topic,cmd.value)
  if(!match||!r.ratings||r.ratings.some(item=>item.answer===match))return {match}
  const {results}=await db.prepare("SELECT answer, uses FROM answer_counts WHERE topic=? AND answer IN ('',?)")
    .bind(r.topic,match).all<Count>()
  const plays=results.find(a=>!a.answer)?.uses??0
  // Exclude the current room's answers from the frequency denominator.
  return {match,previous:results.find(a=>a.answer===match)?.uses??0,
    plays:Math.max(0,plays-r.players.filter(p=>p.answers.length>0).length)}
}

export async function closeCounts(db:D1Database,r:Room,last?:string){
  if(!r.ratings?.length)return
  const {results}=await db.prepare('SELECT answer, uses FROM answer_counts WHERE topic=? AND answer IN (SELECT value FROM json_each(?))')
    .bind(r.topic,JSON.stringify(r.ratings.map(a=>a.answer))).all<Count>()
  const totals=new Map(results.map(a=>[a.answer,a.uses]))
  for(const a of r.ratings)a.total=(totals.get(a.answer)??0)+Number(last===a.answer)
}

// Every statement in the D1 transaction checks the SAME old version. If a race
// was lost, neither the counters nor the room are changed. A retry revalidates.
export const incrementSQL=`INSERT INTO answer_counts(topic,answer,uses)
 SELECT ?, ?, 1 FROM rooms WHERE code=? AND version=?
 ON CONFLICT(topic,answer) DO UPDATE SET uses=uses+1`
export const updateSQL='UPDATE rooms SET version=version+1, updated=?, state=? WHERE code=? AND version=?'
export async function commitRoom(db:D1Database,r:Room,version:number,now:number,snapshot:string,accepted?:string,first=false){
  const update=db.prepare(updateSQL).bind(now,snapshot,r.code,version)
  if(!accepted)return (await update.run()).meta.changes>0
  const count=(key:string)=>db.prepare(incrementSQL).bind(r.topic,key,r.code,version)
  const batch=await db.batch([count(accepted),...(first?[count('')]:[]),update])
  return batch[batch.length-1].meta.changes>0
}
