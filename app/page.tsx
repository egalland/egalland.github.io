"use client"
import { useState, useRef, useEffect, useCallback, type FormEvent } from "react"
import { CircleHelp, BarChart3, Globe2, Plus, Ticket, Check, Flag, SkipForward, X, LogOut, Trophy, DoorOpen, ScanFace, LayoutGrid, UserRound, UsersRound } from "lucide-react"
import { Stage } from './Stage'
import { Brand } from './Art'
import { Podium, CharacterButton, Gallery, PrepareCast } from './Characters'
import { cast, castIndex } from '../game/cast.ts'
import { NAME_LIMIT, nickname } from '../game/nickname.ts'
import { gameLink } from '../game/addresses.ts'
import { RoomChoice, RoomBrowser, roomRequest } from './Rooms'
import './characters.css'
import './rarity.css'
import './show.css'
import './studio.css'
import './buzzer.css'
import './rooms.css'
import type {Attempt} from '../game/buzzer.ts'
import {useShow,type Show} from './useShow'
import {SoundButton,ShowLayer,RoundIntro,GameStage,GameMarquee,ReactionLine,Rehearsal} from './Show'
import { Lobby, Modal, Results, Rules, Statistics, Topics, time, mean, type Send } from './Widgets'
import { emptyTotals, GOAL, valueOf, rarities, type Action, type Feedback, type Participant, type View, type Totals, type RoomMode } from '../game/themes.ts'

type Session={code:string,token:string,solo?:boolean}
type Dialog='rules'|'stats'|'quit'|'leave'|'topics'|'gallery'|'solo'|'create'|'rooms'|null
type StorageStats={stats:Totals,rounds:string[]}
function getStats():StorageStats{
  try{const x=JSON.parse(localStorage.getItem('gr-stats')||'null');if(x?.stats&&x.rounds)return x}catch{}
  return {stats:emptyTotals(),rounds:[]}
}
function record(room:View){
  const me=room.players.find(p=>p.id===room.me)
  const {stats,rounds}=getStats()
  const key=room.me+'-'+room.round
  if(!me||me.status==='waiting'||rounds.includes(key))return stats
  stats.rounds++
  stats.score+=me.points
  stats.rarityPoints=(stats.rarityPoints??0)+room.ratings.reduce((n,a)=>n+(me.answers.includes(a.answer)?a.tier:0),0)
  stats.valid+=me.count
  stats.attempts+=me.attempts
  stats.ms+=me.elapsed
  if(me.rank===1)stats.wins++
  if(me.rank){
    stats.finished++
    if(!stats.best||stats.best>me.elapsed)stats.best=me.elapsed
  }
  try{localStorage.setItem('gr-stats',JSON.stringify({stats,rounds:[...rounds.slice(-300),key]}))}catch{}
  return stats
}
const idle='La connexion au plateau a été interrompue. Nouvelle tentative…'
export default function Game(){
 const [name,setName]=useState('')
 const [avatar,setAvatar]=useState(0)
 const [taken,setTaken]=useState<number[]>([])
 const [retryJoin,setRetryJoin]=useState<{code:string,fromList:boolean}|null>(null)
 const [code,setCode]=useState('')
 const [joining,setJoining]=useState(false)
 const [room,setRoom]=useState<View|null>(null)
 const [stats,setStats]=useState<Totals>(emptyTotals)
 const [modal,setModal]=useState<Dialog>(null)
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [feedback,setFeedback]=useState<Feedback>()
 const [clock,setClock]=useState(0)
 const show=useShow(room,clock)
 const {receive}=show
 const session=useRef<Session|null>(null)
 const latest=useRef<View|null>(null)
 const offset=useRef(0)
 const locked=useRef(false)
 const loading=useRef(false)
 const nameInput=useRef<HTMLInputElement>(null)
 const codeInput=useRef<HTMLInputElement>(null)
 const home=useCallback(()=>{
    receive(latest.current,null,0)
    session.current=null
    latest.current=null
    setRoom(null)
    setModal(null)
    setFeedback(undefined)
    setJoining(false)
    setCode('')
    setError('')
    setTaken([]);setRetryJoin(null)
    try{sessionStorage.removeItem('gr-seat')}catch{}
    try{history.replaceState(null,'',gameLink(location.href))}catch{}
 },[receive])
 const transmit=useCallback(async (action:Action,data:Record<string,unknown>={})=>{
   const poll=action==='poll'
   const seat=session.current
   const entering=action==='create'||action==='join'
   if((poll&&loading.current)||(!poll&&locked.current)||(!entering&&!seat))return false
   if(poll)loading.current=true
   else {locked.current=true;setBusy(true);setError('')}
   const t=Date.now()
   try{
    const result=await roomRequest({...seat,round:latest.current?.round,action,...data})
    if(seat!==session.current)return false
    if(result.error){
      if(result.gone&&!entering)home()
      if(result.taken&&action==='join'){
        setTaken(result.taken)
        setRetryJoin({code:String(data.code),fromList:data.fromList===true})
        setModal('gallery')
      }else if(action==='join'&&data.fromList){
        setTaken([]);setRetryJoin(null)
        setModal('rooms')
      }
      setError(result.error??'Réessaie dans un instant.')
      return false
    }
    const r=result.room
    if(action==='leave'){home();return true}
    if(!r)return false
    const current=r.players.find(p=>p.id===r.me)
    if(current&&cast[current.avatar]&&(entering||action==='character'||!latest.current)){
      setAvatar(current.avatar)
      setTaken([])
      setRetryJoin(null)
      try{localStorage.setItem('gr-character',cast[current.avatar].id)}catch{}
    }
    if(entering&&result.token){
      session.current={code:r.code,token:result.token,solo:r.mode==='solo'}
      try{
        sessionStorage.setItem('gr-seat',JSON.stringify(session.current))
        localStorage.setItem('gr-name',r.players.find(p=>p.id===r.me)!.name)
      }catch{}
      try{history.replaceState(null,'',gameLink(location.href,r.code,r.mode==='solo'))}catch{}
    }
    if(!latest.current||r.version>=latest.current.version){
      const same=r.round===latest.current?.round&&r.phase===latest.current.phase
      if(!same){
         window.scrollTo(0,0)
         setModal(null);setFeedback(undefined);setError('')
         if(r.phase==='results')setStats(record(r))
      }
      if(!same||Date.now()-t<900)offset.current=result.now-(t+Date.now())/2
      const now=Date.now()+offset.current
      setClock(c=>same&&r.phase==='playing'?Math.max(c,now):now)
      if(!same||r.version!==latest.current?.version){
        receive(latest.current,r,now,action==='answer')
        setRoom(r)
      }
      latest.current=r
      if(result.feedback)setFeedback(result.feedback)
    }
    setError(e=>e===idle?'':e)
    return true
   }catch{
     if(seat!==session.current)return false
     setError(poll?idle:'Connexion impossible. Réessaie dans un instant.')
     return false
   }finally{
     if(poll)loading.current=false
     else{locked.current=false;setBusy(false)}
   }
 },[home,receive])
 useEffect(()=>{
   // Une seule reprise de session après l’hydratation, même en mode strict.
   let mounted=true
   queueMicrotask(()=>{
     if(!mounted)return
     try{setAvatar(Math.max(0,castIndex(localStorage.getItem('gr-character'))))}catch{}
     setStats(getStats().stats)
     const params=new URLSearchParams(location.search)
     const invite=params.get('salon')?.toUpperCase().slice(0,6)
     if(invite){setCode(invite);setJoining(true)}
     try{
       setName(localStorage.getItem('gr-name')??'')
       const seat=JSON.parse(sessionStorage.getItem('gr-seat')||'null')
       const resume=seat?.solo?!invite&&params.get('solo')==='1':seat?.code===invite
       if(seat?.code&&seat?.token&&resume&&!session.current){session.current=seat;void transmit('poll')}
     }catch{}
   })
   const update=()=>{if(session.current&&!document.hidden)void transmit('poll')}
   let lastPoll=0
   const id=setInterval(()=>{
     // En solo il suffit de maintenir la session, sans surveiller d’autres joueurs.
     if(session.current&&((!session.current.solo&&!document.hidden)||Date.now()-lastPoll>=10000)){
       lastPoll=Date.now()
       void transmit('poll')
     }
   },1000)
   document.addEventListener('visibilitychange',update)
   return ()=>{mounted=false;clearInterval(id);document.removeEventListener('visibilitychange',update)}
 },[transmit])
 useEffect(()=>{
   if(room?.phase!=='playing')return
   const id=setInterval(()=>setClock(c=>Math.max(c,Date.now()+offset.current)),100)
   return ()=>clearInterval(id)
 },[room?.phase])
 const send:Send=(action,value)=>transmit(action,{value,requestId:crypto.randomUUID()})
 const open=(what:Dialog)=>{setModal(what);setError('')}
 const close=()=>{setModal(null);setError('');setRetryJoin(null);setTaken([])}
 const dismiss=()=>{
   if(busy)return
   close()
   if(modal==='gallery'&&retryJoin?.fromList)setModal('rooms')
 }
 const pickCharacter=()=>open('gallery')
 async function selectCharacter(index:number){
    const character=cast[index]
    if(!character||busy)return
    if(room){
       if(!await send('character',character.id))return
    }else{
       setAvatar(index)
       try{localStorage.setItem('gr-character',character.id)}catch{}
       if(retryJoin){
         const ok=await transmit('join',{name,character:character.id,...retryJoin})
         if(!ok)return
       }
    }
    show.sound.play('select')
    close()
 }
 const profile=nickname(name)
 const available=NAME_LIMIT-name.length
 const editName=(text:string)=>{setName(text);setError('')}
 const create=(mode:RoomMode,value?:string)=>void transmit('create',{mode,name,character:cast[avatar].id,value})
 const join=(selected:string,fromList=false)=>void transmit('join',{name,character:cast[avatar].id,code:selected,fromList})
 function identify(intent:'solo'|'create'|'join'){
    if(profile.error){setError(profile.error);nameInput.current?.focus();return}
    if(intent!=='join'){open(intent);return}
    if(code.length!==6){setError('Le code du salon contient six caractères.');codeInput.current?.focus();return}
    join(code)
 }
 function enter(e:FormEvent){
    e.preventDefault()
    identify(joining?'join':'solo')
 }
 const me=room?.players.find(p=>p.id===room.me)
 const solo=room?.mode==='solo'
 const leaveLabel=solo?'Quitter la partie':'Quitter le salon'
 const pick=()=>open('topics')
 const askLeave=()=>open('leave')
 const results=room?.phase==='results'&&!show.ending
 const scene=!room?'home':show.count?'intro':results?(show.winner?'won':'cut'):'playing'===room.phase||show.ending?'playing':'lobby'
 return <main className={room?'game inner':'game entry'} data-scene={scene} data-effect={show.cue?.kind} data-reveal={show.reveal||undefined}>
  <Stage show={!room}/>
  {room&&me&&<><PrepareCast index={me.avatar}/><ShowLayer room={room} show={show}/></>}
  <header className="top">
   {!room?<div className="live"><i/> EN DIRECT</div>:<div className="roomId"><Brand small/><span>{solo?'SOLO':room.code}</span></div>}
   <nav>
    <SoundButton show={show}/>
    {results&&<button className="circle guide" aria-label="Changer d’alien" onClick={pickCharacter}><LayoutGrid/><span>Changer d’alien</span></button>}
    <button className="circle" aria-label="Mes statistiques" title="Mes statistiques" onClick={()=>open('stats')}><BarChart3/></button>
    <button className="circle guide" aria-label="Règles du jeu" onClick={()=>open('rules')}><CircleHelp/><span>Règles du jeu</span></button>
    {room&&<button className="circle leave" aria-label={leaveLabel} title={leaveLabel} onClick={askLeave}><LogOut/></button>}
   </nav>
  </header>
  {!room&&<div className="home">
    <h1><Brand/></h1>
    <div className="tagline"><span>1 thème</span><b>✦</b><span>10 réponses</span><b>✦</b><span>1 à 8 joueurs</span></div>
    <div className="cast" aria-hidden="true">
     <Podium index={avatar} nickname={profile.name}/>
     <div className="duel"><span>VS</span></div>
     <Podium index={avatar===1?0:1} right/>
    </div>
    <form className="panel signin" onSubmit={enter} noValidate>
      <label htmlFor="nickname">
       Ton pseudo<i aria-hidden="true"/>
       <span className="capacity" aria-hidden="true">
        {available===0?NAME_LIMIT+' / '+NAME_LIMIT:available+(available===1?' restant':' restants')}
       </span>
      </label>
      <div className="nameBox">
       <ScanFace className="userIcon" size={25} strokeWidth={2.1}/>
       <input ref={nameInput} id="nickname" autoComplete="nickname" spellCheck={false} required maxLength={NAME_LIMIT}
        aria-invalid={!!error&&error===profile.error} aria-describedby={error&&!modal&&error===profile.error?'entry-error':undefined}
        placeholder="Entre ton pseudo" value={name} onChange={e=>editName(e.target.value)}/>
      </div>
      {joining&&<><label htmlFor="room-code">Code du salon</label><div className="nameBox codeBox"><Ticket/><input id="room-code" ref={codeInput} placeholder="ABC123" spellCheck={false} required autoComplete="off" maxLength={6} value={code} onChange={e=>{setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''));setError('')}}/></div></>}
      <CharacterButton index={avatar} open={pickCharacter} disabled={busy}/>
      {error&&!modal&&<div className="err" role="alert" id="entry-error">{error}</div>}
      <button className="btn green" disabled={busy} type="submit" aria-haspopup={joining?undefined:'dialog'}>{joining?<DoorOpen/>:<UserRound/>} {busy?'Connexion…':joining?'Rejoindre le salon':'Jouer en solo'}</button>
      {joining?<button className="back" type="button" disabled={busy} onClick={home}>Retour à l’accueil</button>:<>
        <button className="btn violet" type="button" disabled={busy} aria-haspopup="dialog" onClick={()=>open('rooms')}><Globe2/>Salons libres</button>
        <div className="inviteActions">
         <button type="button" disabled={busy} aria-haspopup="dialog" onClick={()=>identify('create')}><Plus/>Créer un salon</button>
         <button type="button" disabled={busy} onClick={()=>{setJoining(true);setError('');setTimeout(()=>(name.trim()?codeInput:nameInput).current?.focus(),20)}}><Ticket/>Entrer un code</button>
        </div>
      </>}
    </form>
  </div>}
  {room&&me&&<div className="content">
     {room.phase==='lobby'?<Lobby {...{room,pick,send,busy,pickCharacter}}/>:results?<Results {...{room,pick,send,busy,show}}/>:show.count?<RoundIntro room={room} count={show.count}/>:<Play key={room.round} {...{room,me,send,busy,feedback,clock,show}} quit={()=>open('quit')}/>}
     {error&&!modal&&<button className="toast err" onClick={()=>setError('')} role="alert">{error}<X size={18}/></button>}
  </div>}
  {modal&&<Modal close={dismiss} title={({rules:'Règles du jeu',stats:'Mes statistiques',quit:'Abandonner la manche ?',leave:leaveLabel+' ?',topics:'Choisis un thème',gallery:'Choisis ton alien',solo:'Solo · Choisis un thème',create:'Créer un salon',rooms:'Salons libres'})[modal]} wide={modal==='topics'||modal==='solo'||modal==='gallery'}>
   {modal==='solo'?<Topics selected="" busy={busy} choose={id=>create('solo',id)}/>:
    modal==='create'?<RoomChoice create={create} busy={busy}/>:
    modal==='rooms'?<RoomBrowser {...{name,busy,error,create}} edit={editName} join={id=>join(id,true)}/>:
    modal==='gallery'?<Gallery index={me?.avatar??avatar} busy={busy} select={selectCharacter} error={error}
      taken={room?.taken??taken}/>:modal==='rules'?<><Rehearsal index={me?.avatar??avatar} show={show}/><Rules/></>:modal==='stats'?<Statistics room={room} totals={stats}/>:modal==='topics'&&room?<Topics selected={room.selection} busy={busy} choose={async id=>{if(await send('choose',id))close()}}/>:
    <div className="confirm">
     <p>{modal==='quit'?solo?'Tes points sont conservés. Tu passes au bilan de cette manche.':'Tu gardes tes points et tu pourras toujours demander à passer au thème suivant.':solo?'Tu retourneras à l’accueil. Les manches terminées restent dans tes statistiques.':room?.mode==='open'?'Tu libères ta place. Si tu es le dernier à partir, le salon disparaîtra de la liste.':'Tu perdras ta place. Pour revenir, tu devras rejoindre à nouveau le salon avec son code.'}</p>
     <button className="btn red" disabled={busy} onClick={async()=>{if(await send(modal==='quit'?'quit':'leave'))close()}}>{modal==='quit'?'Abandonner':leaveLabel}</button>
     <button className="back" onClick={close}>Annuler</button>
    </div>}
   {error&&modal!=='gallery'&&modal!=='rooms'&&<p className="err" role="alert">{error}</p>}
  </Modal>}
 </main>
}

function Play({room,me,send,busy,feedback,clock,show,quit}:{room:View,me:Participant,send:Send,busy:boolean,feedback?:Feedback,clock:number,show:Show,quit:()=>void}){
 const [word,setWord]=useState('')
 const [attempt,setAttempt]=useState<Attempt>()
 const field=useRef<HTMLInputElement>(null)
 const own=show.live.find(c=>c.playerId===me.id)
 const active=me.status==='playing'
 const spectator=me.status==='waiting'
 const stamp=active||spectator?Math.max(0,(room.stop||clock)-room.start):me.elapsed
 const seats=room.players.filter(p=>p.status!=='waiting').length
 const watchers=room.players.filter(p=>p.status==='waiting'&&p.connected)
 useEffect(()=>{if(active)field.current?.focus({preventScroll:true})},[active])
 useEffect(()=>{
   // Safari et Chrome mobile réduisent la fenêtre visuelle quand le
   // clavier apparaît, sans forcément changer la hauteur CSS de page.
   const viewport=window.visualViewport
   const frame=field.current?.closest<HTMLElement>('.match')
   if(!viewport||!frame||!active)return
   const sync=()=>{
     const keyboard=viewport.height+135<window.innerHeight&&viewport.scale===1
     frame.toggleAttribute('data-keyboard',keyboard)
     if(keyboard)frame.style.setProperty('--visible-height',Math.round(viewport.height)+'px')
     else frame.style.removeProperty('--visible-height')
     if(keyboard&&field.current===document.activeElement){
       const rect=field.current!.getBoundingClientRect()
       const top=rect.bottom+45-viewport.height
       if(top>viewport.offsetTop||rect.top<viewport.offsetTop){
         window.scrollBy(0,top-viewport.offsetTop)
       }
     }
   }
   viewport.addEventListener('resize',sync)
   sync()
   return ()=>{
     frame.removeAttribute('data-keyboard')
     frame.style.removeProperty('--visible-height')
     viewport.removeEventListener('resize',sync)
   }
 },[active])
 async function answer(e:FormEvent){
   e.preventDefault()
   if(!active||!word.trim()||busy||show.ending)return
   const before=word
   setAttempt(previous=>({id:(previous?.id??0)+1,since:Math.max(me.signal?.at??0,own?.at??0),pending:true}))
   setWord('')
   field.current?.focus({preventScroll:true})
   const ok=await send('answer',before)
   setAttempt(current=>current&&{...current,pending:false})
   if(!ok)setWord(current=>current||before)
 }
 return <div className="match" data-players={seats} data-group={seats>2||undefined} data-crowd={seats>4||undefined} data-ending={show.ending||undefined}>
   <GameStage room={room} me={me} show={show} stamp={time(stamp)} attempt={attempt}/>
   <div className="mainGame panel">
    <GameMarquee room={room} show={show} stamp={time(stamp)}/>
    {active?<><form className="answer" onSubmit={answer}><input aria-label="Ta réponse" enterKeyHint="send" ref={field} placeholder="Écris ta réponse…" value={word} autoCorrect="off" autoComplete="off" spellCheck={false} maxLength={90} onChange={e=>setWord(e.target.value)}/><button type="submit" className="btn green" aria-label="Valider" disabled={busy}><Check strokeWidth={3}/></button></form>
    <div className={'feedback '+(feedback?.kind??'')} aria-live="polite" data-kind={own?.kind}><span key={me.signal?.at??'idle'}><ReactionLine cue={own}/>{feedback?.message??'Valide avec Entrée ou le bouton vert.'}</span></div></>:
    <div className="done">{me.rank?<><Trophy/> {me.rank===1?'Premier !':me.rank+'e place !'} +{me.speed} pts de bonus</>:spectator?'Tu pourras jouer dès la prochaine manche.':me.status==='gaveup'?'Tu as abandonné cette manche.':'Ta manche est terminée.'}
     {!spectator&&<small>{me.points} points · {mean(me.elapsed,me.count)} par réponse</small>}</div>}
    {!spectator&&<>
      <div className="myCount"><span>Tes réponses</span><strong>{me.count} / {GOAL}</strong></div>
      <ol className="slots">{Array.from({length:GOAL},(_,i)=>{
        const answer=me.answers[i]
        const rating=room.ratings.find(a=>a.answer===answer)
        const hint=rating?rarities[rating.tier]+(rating.previous===0?' · estimation':' · déjà donnée '+rating.previous+' fois'):''
        return <li className={answer?'filled':''} key={i+'-'+(answer??'')} data-tier={rating?.tier} title={hint}>
          <span>{i+1}</span>{answer&&<><b>{answer}</b><em aria-label={hint+' +'+valueOf(rating)+' points'}>+{valueOf(rating)}</em></>}
        </li>
      })}</ol>
    </>}
    {room.votes>0&&<div className="voteNotice">{room.players.filter(p=>p.vote&&p.connected).map(p=>p.name).join(', ')} {room.votes===1?'veut':'veulent'} passer. {room.needed-room.votes} vote{room.needed-room.votes>1?'s':''} de plus pour finir.</div>}
    {watchers.length>0&&<div className="watchers"><UsersRound size={15}/> En attente · {watchers.map(p=>p.name).join(', ')}</div>}
    {!spectator&&!show.ending&&<div className="playActions">{active&&<button className="textBtn" onClick={quit}><Flag size={17}/>Abandonner</button>}
     <button className={'textBtn pass'+(me.vote?' chosen':'')} disabled={busy} onClick={()=>send('vote',me.vote?'no':'yes')}><SkipForward size={19}/>{me.vote?'Retirer mon vote':'Passer le thème'}{room.mode!=='solo'&&' · '+room.votes+'/'+room.needed}</button></div>}
   </div>
 </div>
}
