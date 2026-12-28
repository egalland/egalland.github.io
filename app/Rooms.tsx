import {useCallback,useEffect,useRef,useState} from 'react'
import {Globe2,LockKeyhole,Plus,Radio,RefreshCw,ScanFace,UsersRound} from 'lucide-react'
import {Alien,DisplayName} from './Characters'
import {roomEndpoint} from '../game/addresses.ts'
import {nickname,NAME_LIMIT} from '../game/nickname.ts'
import {MAX,randomLabel,theme,type OpenRoom,type Reply} from '../game/themes.ts'

export async function roomRequest(data:Record<string,unknown>,signal=AbortSignal.timeout(10500)){
  const response=await fetch(roomEndpoint(location.origin),{
    method:'POST',headers:{'Content-Type':'application/json'},credentials:'same-origin',redirect:'error',
    cache:'no-store',body:JSON.stringify(data),signal
  })
  const result:Reply=await response.json()
  if(!response.ok&&!result.error)throw Error('Plateau indisponible')
  return result
}

type Create=(mode:'private'|'open')=>void
export function RoomChoice({create,busy}:{create:Create,busy:boolean}){
  return <div className="roomChoice">
    <button disabled={busy} onClick={()=>create('open')}>
      <span className="accessIcon"><Globe2/></span>
      <span><b>Salon libre</b><small>Tout le monde peut le rejoindre sans code. Ton pseudo et ton alien apparaissent dans la liste.</small></span>
    </button>
    <button disabled={busy} onClick={()=>create('private')}>
      <span className="accessIcon"><LockKeyhole/></span>
      <span><b>Salon privé</b><small>Seuls les joueurs qui ont ton code ou ton lien peuvent entrer.</small></span>
    </button>
  </div>
}

function useRooms(){
  const [rooms,setRooms]=useState<OpenRoom[]>()
  const [failed,setFailed]=useState(false)
  const [pending,setPending]=useState(false)
  const current=useRef<AbortController|null>(null)
  const refresh=useCallback(async()=>{
    if(current.current||document.hidden)return
    const request=new AbortController()
    current.current=request
    setPending(true)
    const timeout=window.setTimeout(()=>request.abort(),9000)
    try{
      const data=await roomRequest({action:'list'},request.signal)
      if(!data.rooms||data.error)throw Error()
      if(current.current!==request)return
      setRooms(data.rooms)
      setFailed(false)
    }catch{
      if(current.current===request)setFailed(true)
    }finally{
      window.clearTimeout(timeout)
      if(current.current===request){
        current.current=null
        setPending(false)
      }
    }
  },[])
  useEffect(()=>{
    void refresh()
    const timer=window.setInterval(refresh,6500)
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      document.removeEventListener('visibilitychange',refresh)
      window.clearInterval(timer)
      current.current?.abort()
      current.current=null
    }
  },[refresh])
  return {rooms,pending,failed,refresh}
}

type BrowserProps={
  name:string,edit:(name:string)=>void,busy:boolean,error:string,create:Create,join:(code:string)=>void
}
export function RoomBrowser({name,edit,busy,error,create,join}:BrowserProps){
  const {rooms,pending,failed,refresh}=useRooms()
  const input=useRef<HTMLInputElement>(null)
  const [issue,setIssue]=useState('')
  function enter(code?:string){
    const {error}=nickname(name)
    if(error){setIssue(error);input.current?.focus();return}
    if(code)join(code)
    else create('open')
  }
  return <div className="roomBrowser">
    <label className="roomProfile">
      <ScanFace size={21}/><span>Ton pseudo</span>
      <input ref={input} value={name} aria-label="Ton pseudo pour les salons libres" placeholder="Entre ton pseudo" required maxLength={NAME_LIMIT} disabled={busy}
        spellCheck={false} autoComplete="nickname" aria-invalid={!!issue}
        onChange={event=>{setIssue('');edit(event.target.value)}}/>
    </label>
    {(issue||error)&&<p role="alert" className="err">{issue||error}</p>}
    <div className="roomsBar">
      <span><Radio size={18}/>{failed?'Hors connexion':!rooms?'Recherche…':rooms.length+' salon'+(rooms.length===1?' libre':'s libres')}</span>
      <button onClick={refresh} disabled={pending||busy} title="Actualiser la liste" aria-label="Actualiser les salons" data-loading={pending||undefined}><RefreshCw size={17}/>Actualiser</button>
    </div>
    {failed?<div className="emptyRooms" role="status"><b>Liste indisponible</b><p>Vérifie ta connexion ou réessaie dans un instant.</p></div>:
     !rooms?<div className="emptyRooms" role="status"><b>Recherche de salons…</b></div>:
     !rooms.length?<div className="emptyRooms" role="status">
       <div className="scout"><Alien index={2} portrait motion="mini"/></div>
       <b>Aucun salon libre pour le moment</b>
       <p>Ouvre le premier et laisse les autres te rejoindre.</p>
     </div>:<ul className="roomList">
       {rooms.map(room=>{
         const topic=theme(room.topic)?.label??randomLabel
         const playing=room.phase==='playing'
         const state=playing?'En cours':room.phase==='lobby'?'En attente':'Entre deux manches'
         return <li key={room.code}>
          <button type="button" className="roomRow" disabled={busy} onClick={()=>enter(room.code)}
            aria-label={'Rejoindre · Hôte '+room.name+' · '+topic+' · '+room.count+' sur '+MAX+' · '+state+(playing?' · Tu joueras à la prochaine manche':'')}>
           <Alien index={room.avatar} portrait motion="still"/>
           <span className="roomInfo">
             <b><DisplayName name={room.name}/></b>
             <span>{topic}</span>
             <small data-wait={playing||undefined}>{state}</small>
           </span>
           <span className="roomJoin">
             <span><UsersRound size={15}/>{room.count}/{MAX}</span>
             <strong>Rejoindre</strong>
           </span>
          </button>
         </li>
       })}
     </ul>}
    {rooms?.some(room=>room.phase==='playing')&&!failed&&<p className="waitNote">Si la manche est en cours, tu regardes la fin et tu joues dès la suivante.</p>}
    <button className="btn green" disabled={busy} onClick={()=>enter()}><Plus/>Créer un salon libre</button>
    <p className="roomPrivacy">La liste affiche le pseudo et l’alien de l’hôte.</p>
  </div>
}
