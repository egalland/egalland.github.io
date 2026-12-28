import {presenceMs,publicListing,type Room} from './engine.ts'
import type {OpenRoom} from './themes.ts'

// La fenêtre sur l’index rooms_updated borne les lectures. Un ancien salon
// sans mode explicite ne peut pas être publié par cette requête.
export const directorySQL=`SELECT state FROM rooms
 WHERE updated > ? AND json_extract(state,'$.mode') = 'open'
 AND json_array_length(state,'$.players') > 0
 ORDER BY updated DESC LIMIT 80`

const order={lobby:0,results:1,playing:2}
export async function listRooms(db:D1Database,now:number){
  const {results}=await db.prepare(directorySQL).bind(now-presenceMs).all<{state:string}>()
  const rooms:OpenRoom[]=[]
  for(const {state} of results){
    const summary=publicListing(JSON.parse(state) as Room,now)
    if(summary)rooms.push(summary)
  }
  // Une mise à jour de présence ne doit pas déplacer un bouton sous le doigt.
  return rooms.sort((a,b)=>order[a.phase]-order[b.phase]||a.code.localeCompare(b.code))
}
