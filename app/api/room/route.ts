import { env } from 'cloudflare:workers'
import { admit, apply, openGame, refresh, RuleError, view } from '../../../game/engine.ts'
import { listRooms } from '../../../game/directory.ts'
import { prepareAnswer, closeCounts, commitRoom } from '../../../game/history.ts'
import type { Command, Room } from '../../../game/engine.ts'
import type { Reply } from '../../../game/themes.ts'
import { acceptsRoomPost, roomHeaders, roomPreflight } from '../../../game/roomAccess.ts'

const ttl = 24*3600000
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function randomCode(){
  return Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>alphabet[x%32]).join('')
}
export function OPTIONS(req:Request){
  return roomPreflight(req)
}
export async function POST(req:Request){
  const reply=(body:Omit<Reply,'now'>,status=200)=>
    Response.json({...body,now:Date.now()},{status,headers:roomHeaders(req)})
  try{
    if(!acceptsRoomPost(req))return reply({error:'Requête invalide.'},400)
    const raw=await req.text()
    if(raw.length>1300) return reply({error:'Message trop long.'},413)
    const cmd:Command & {code?:string,token?:string}|{action:'list',requestId?:string}=JSON.parse(raw)
    if(!cmd||typeof cmd.action!=='string'||(cmd.requestId&&typeof cmd.requestId!=='string'))throw new RuleError('Commande invalide.')
    const db=env.DB!
    if(cmd.action==='list')return reply({rooms:await listRooms(db,Date.now())})
    if(cmd.action==='create'){
      const now=Date.now()
      await db.prepare('DELETE FROM rooms WHERE code IN (SELECT code FROM rooms WHERE updated < ? LIMIT 100)').bind(now-ttl).run()
      for(let i=0;i<5;i++){
        const {room,player}=openGame(randomCode(),cmd,now)
        const insert=await db.prepare('INSERT OR IGNORE INTO rooms(code, version, updated, state) VALUES (?,1,?,?)')
          .bind(room.code,now,JSON.stringify(room)).run()
        if(insert.meta.changes)return reply({token:player.secret,room:view(room,player,now,1)})
      }
      throw new RuleError('Réessaie de créer ton salon.')
    }
    const code=String(cmd.code??'').trim().toUpperCase()
    if(!/^[A-Z2-9]{6}$/.test(code)) throw new RuleError('Entre les six caractères du code.')
    for(let i=0;i<10;i++){
      const row=await db.prepare('SELECT version, state, updated FROM rooms WHERE code=?').bind(code)
        .first<{version:number,state:string,updated:number}>()
      const now=Date.now()
      if(!row||now-row.updated>ttl)throw new RuleError('Salon introuvable ou expiré. Vérifie le code.',true)
      const r:Room=JSON.parse(row.state)
      const previousPhase=r.phase
      const joining=cmd.action==='join'
      let p=r.players.find(m=>m.secret===cmd.token&&!m.left)
      if(!joining&&!p)throw new RuleError('Tu as quitté le salon. Rejoins-le pour rejouer.',true)
      if(p&&(now-p.seen>=12000||cmd.action!=='poll'))p.seen=now
      refresh(r,now)
      if(joining)p=admit(r,cmd,now)
      const prepared=await prepareAnswer(db,r,cmd)
      const feedback=joining?undefined:apply(r,p!,cmd,now,prepared)
      const accepted=feedback?.kind==='ok'?p!.answers.at(-1):undefined
      if(previousPhase==='playing'&&r.phase==='results')await closeCounts(db,r,accepted)
      const snapshot=JSON.stringify(r)
      const changed=snapshot!==row.state
      if(changed){
        // A concurrent answer or poll may have changed the room. Re-evaluate on the latest state.
        if(!await commitRoom(db,r,row.version,now,snapshot,accepted,p!.answers.length===1))continue
      }
      return reply({token:joining?p!.secret:undefined,room:view(r,p!,now,row.version+Number(changed)),feedback})
    }
    return reply({error:'Salon très actif, réessaie.'},409)
  }catch(e){
    if(e instanceof RuleError)return reply({error:e.message,gone:e.gone,taken:e.taken},400)
    if(e instanceof SyntaxError)return reply({error:'Données invalides.'},400)
    console.error('Échec de synchronisation',e instanceof Error ? e.name : 'unknown')
    return reply({error:'Plateau indisponible. Réessaie dans un instant.'},503)
  }
}
