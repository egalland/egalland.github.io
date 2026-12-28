import {memo, useEffect, useRef, useState, type CSSProperties} from 'react'
import {Clock3, Crown, Flag, Gem, Sparkles, Timer, Trophy, Volume2, VolumeX, Zap} from 'lucide-react'
import {Alien, Podium, DisplayName} from './Characters'
import {Buzzer,ReadyDesk} from './Buzzer'
import {useSightlines} from './Watch'
import {attention,observes,response,type Mood,type Observer} from '../game/attention.ts'
import {cast} from '../game/cast.ts'
import {verdict,type Attempt} from '../game/buzzer.ts'
import {GOAL,theme,type Participant,type View} from '../game/themes.ts'
import {playPose,resultPose,time,type Expression,type Moment,type SignalKind} from '../game/show.ts'
import type {Show} from './useShow'

const colors=['#ffe674','#4bffe2','#fa80e4','#fbfaf0','#abff65','#fc8855']

export function SoundButton({show}:{show:Show}){
  const label=show.enabled?'Couper le son':'Activer le son'
  return <button type="button" className={'circle soundSwitch'+(show.enabled?'':' muted')}
    onClick={show.toggle} title={label} aria-label={label}>{show.enabled?<Volume2/>:<VolumeX/>}</button>
}

// Les deux canons en bord de plateau n'interceptent aucun clic. Chaque ruban
// a un déplacement horizontal et une chute indépendants, comme les projectiles.
const Confetti=memo(function Confetti({full}:{full:boolean}){
  return <div className={'paperShower'+(full?' big':'')} aria-hidden="true">
   {Array.from({length:full?74:26},(_,i)=>{
     // Distances, angles et durées indépendants pour que les papiers se
     // dispersent une fois en l'air. Même dessin au prochain rendu de React.
     const n=(i*17+5)%73, rise=(i*41+12)%71, spin=(i*29+23)%79
     const style={
       '--dx':(i%2?-1:1)*(10+n*.92)+'vw','--peak':-(17+rise*(full?.79:.6))+'vh',
       '--lag':(i*53%308)+'ms','--fall':((full?1720:1060)+rise*9+spin*3)+'ms',
       '--twist':(i%3?-1:1)*(426+17*spin)+'deg','--paper':colors[(i+rise)%colors.length]
     } as CSSProperties
     return <span key={i} style={style}><i/></span>
   })}
  </div>
})

export function ShowLayer({room,show}:{room:View,show:Show}){
  const {cue,started,reveal,winner}=show
  const results=room.phase==='results'&&!show.ending
  const line=room.round+'-'+room.phase
  const fireworks=results?reveal&&!!winner:!show.ending&&(cue?.kind==='win'||cue?.kind==='jackpot'||cue?.kind==='finish')
  return <div className="showLayer" aria-hidden="true">
    {reveal&&room.phase!=='lobby'&&<div className="wipe" key={line}><b/><i/></div>}
    {cue&&<div className="edgeLights" data-kind={cue.kind} key={'light'+cue.playerId+cue.at}/>}
    {started&&<div className="goCue"><strong>GO !</strong></div>}
    {fireworks&&<Confetti key={'paper'+(results?line:cue?.at)} full={results||cue?.kind==='win'}/>}
  </div>
}

export function RoundIntro({room,count}:{room:View,count:number}){
  const topic=theme(room.topic)!
  const cast=room.players.filter(p=>p.status!=='waiting')
  return <section className={'roundIntro'+(cast.length>2?' groupIntro':'')} aria-label="Lancement de la manche">
    <ReadyDesk avatars={cast.map(p=>p.avatar)}/>
    <div className="takeTitle">
      <div className="onSet"><i/>Manche {room.round}</div>
      <h1>{topic.label}</h1>
      <p>{topic.hint}</p>
    </div>
    <div className="lineup">
      <div className="clockFace" data-beat={count} role="timer" aria-label={'Départ dans '+count+(count>1?' secondes':' seconde')}>
        <div className="dialRays"/>
        <div className="dialLights">{Array.from({length:24},(_,n)=>
          <i key={n} style={{'--n':n} as CSSProperties}/>)}</div>
        <strong key={count}>{count}</strong>
      </div>
      {cast.length<=2?cast.map((p,i)=><Podium key={p.id} index={p.avatar} nickname={p.name} right={!!i}/>):null}
      {cast.length===1&&<div className="soloTarget"><span><Trophy/>10</span><b>réponses</b></div>}
    </div>
    {cast.length>2&&<div className="parade" style={{'--players':cast.length} as CSSProperties}>
      {cast.map((p,i)=><div className="entrant" key={p.id} style={{animationDelay:i*48+'ms'}}>
        <Alien index={p.avatar} portrait/><b><DisplayName name={p.name}/></b></div>)}
    </div>}
    <div className="readyBanner">{room.players.find(p=>p.id===room.me)?.status==='waiting'?'En spectateur':room.mode==='solo'?'À toi de jouer !':'À vos claviers !'}</div>
  </section>
}

const tinyText:Record<SignalKind,string>={
  wrong:'Oups !',unsure:'?',win:'1er !',finish:'10/10',giveup:'Abandon',
  streak:'En série !',last:'9/10',rare:'Rare',jackpot:'Très rare',vote:'Vote',correct:'Bien joué'
}

function FlashBadge({cue}:{cue:Moment}){
  const gotPoint=cue.tier!==undefined&&!['finish','win'].includes(cue.kind)
  return <span className="popBadge" data-kind={cue.kind} aria-hidden="true">
    {cue.kind==='jackpot'||cue.kind==='rare'?<Gem/>:cue.kind==='streak'?<Zap/>:cue.kind==='win'?<Crown/>:null}
    {gotPoint?'+'+(10+cue.tier!):tinyText[cue.kind]}
  </span>
}
const Sparks=memo(function Sparks(){
  return <span className="sparks" aria-hidden="true">
    {Array.from({length:9},(_,i)=><i key={i} style={{'--a':(i*40-10)+'deg','--lag':(i*37%150)+'ms'} as CSSProperties}/>)}
  </span>
})

function Contestant({player:p,other,show,small,attempt,right,position,watch,reaction}:{
  player:Participant,other:boolean,show:Show,small:boolean,attempt?:Attempt,right:boolean,position:number
  watch?:Observer,reaction?:Mood
}){
  const cue=show.live.find(c=>c.playerId===p.id)
  const pose=playPose(p,cue)
  const status=p.rank?p.rank===1?'1er':p.rank+'e':p.status==='gaveup'?'Abandon':
    !p.connected||p.status==='left'?'Hors ligne':p.vote?'Vote':!other?'Toi':''
  const resultSound=other?(cue?.kind==='win'&&!show.ending?'rival':undefined):
    show.ending?'correct':cue?.kind
  return <section className={'station'+(other?' other':' self')+(p.rank===1?' first':'')}
      data-kind={cue?.kind} data-side={right?'right':'left'} data-place={position}
      aria-label={p.name+(other?'':' (toi)')} style={{order:position}}>
    <Buzzer avatar={p.avatar} name={p.name} pose={pose} right={right} small={small}
      watch={watch} reaction={reaction} company={reaction?show.sound:undefined}
      attempt={other?undefined:attempt} cue={cue} sound={!other||resultSound?show.sound:undefined} resultSound={resultSound}/>
    {cue&&<FlashBadge key={cue.at} cue={cue}/>}
    {cue&&['wow','win','yes'].includes(pose??'')&&<Sparks key={'s'+cue.at}/>}
    <div className="scoreLine">
      <div className="scoreDigits">
        {status&&<span className="seatStatus">{p.rank===1&&<Crown size={14}/>}{status}</span>}
        <span className="progressText">{p.count}<small>/{GOAL}</small></span>
        <b key={p.points}>{p.points} <small>pts</small></b>
      </div>
      <span className="chargeRail" aria-hidden="true">{Array.from({length:GOAL},(_,i)=>
        <i key={i} className={p.count>i?'lit':''}/>)}</span>
    </div>
  </section>
}

function AirClock({round,stamp}:{round:number,stamp:string}){
  return <div className="airClock">
    <span>Manche {round}</span>
    <b><Clock3 size={17} strokeWidth={2.6}/>{stamp}</b>
  </div>
}

// Attribution fixe pendant toute la manche. Les points changent sur place,
// sans déplacer un candidat lorsqu'un autre répond ou que le classement bouge.
export function GameStage({room,me,show,stamp,attempt}:{
  room:View,me:Participant,show:Show,stamp:string,attempt?:Attempt
}){
  const seats=[me,...room.players.filter(p=>p.id!==me.id)].filter(p=>p.status!=='waiting')
  const {stage,lines}=useSightlines(seats.map(p=>p.avatar))
  const focus=attention(show.live,room.me,attempt,show.clock)
  const source=seats.findIndex(p=>p.id===focus?.source)
  const watchers=seats.map((p,n):Observer|undefined=>{
    const gaze=lines[n]?.[source]
    if(!focus||!gaze||!p.connected||p.status==='left')return
    if(!observes(focus,p.id,show.live.find(c=>c.playerId===p.id),show.clock))return
    return {...gaze,key:focus.key,mood:focus.mood,delay:18+(p.avatar*17+n*13)%71,
      late:Math.max(0,show.clock-(focus.from??show.clock))}
  })
  const reaction=watchers.some(Boolean)?focus?.mood:undefined
  return <div className="candidates" data-size={seats.length} ref={stage}>
    {[0,1].map(side=>{
      const wing=seats.filter((_,i)=>seats.length===3?Number(i>0)===side:i%2===side)
      return wing.length>0?<div key={side} className={'wingSeats '+(side?'eastWing':'westWing')} data-size={wing.length}>
        {wing.map(p=><Contestant key={p.id} other={p.id!==room.me} player={p} right={!!side}
          watch={watchers[seats.indexOf(p)]} reaction={focus?.source===p.id?reaction:undefined}
          show={show} small={wing.length>1} attempt={attempt} position={seats.indexOf(p)+1}/>)}
      </div>:null
    })}
    {seats.length<=2&&<AirClock round={room.round} stamp={stamp}/>}
  </div>
}

// La secousse est locale au décor et au bandeau. Le champ de texte reste
// au même endroit, avec le même focus, y compris si deux erreurs se suivent.
function useImpact(kind?:SignalKind,id?:number){
  const ref=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const node=ref.current
    if(!node||!node.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
    if(kind!=='wrong'&&kind!=='jackpot'&&kind!=='win')return
    const frames=kind==='wrong'?[0,-5,4,-3,2,-1,0].map(x=>({transform:'translateX('+x+'px)'})):
        [1,1.036,.993,1].map(s=>({transform:'scale('+s+')'}))
    const anim=node.animate(frames,{duration:kind==='wrong'?310:435,easing:'ease-out'})
    return ()=>anim.cancel()
  },[kind,id])
  return ref
}

export function GameMarquee({room,show,stamp}:{room:View,show:Show,stamp:string}){
  const topic=theme(room.topic)!
  const impact=useImpact(show.cue?.kind,show.cue?.at)
  const rival=show.live.find(e=>e.kind==='win'&&e.playerId!==room.me)
  return <header className="questionBoard">
    <AirClock round={room.round} stamp={stamp}/>
    <div ref={impact}>
      <h1>{topic.label}</h1>
      <p className="hint">{rival?<strong className="raceResult" role="status"><Crown/>{show.winner?.name} a trouvé les 10 !</strong>:topic.hint}</p>
    </div>
  </header>
}

export function ReactionLine({cue}:{cue?:Moment}){
  if(!cue)return null
  switch(cue.kind){
    case 'streak':return <b><Zap/>En série !</b>
    case 'last':return <b><Zap/>Encore un !</b>
    case 'jackpot':return <b><Gem/>Pépite !</b>
    case 'rare':return <b><Sparkles/></b>
    default:return null
  }
}

export function Verdict({room,show}:{room:View,show:Show}){
  const {winner}=show
  const participants=room.players.filter(p=>p.status!=='waiting')
  const solo=participants.length===1
  const me=participants.find(p=>p.id===room.me)
  const focus=winner??me??participants[0]
  const runner=winner&&participants.length>1?
    me&&me.id!==winner.id?me:participants.filter(p=>p.id!==winner.id).sort((a,b)=>b.points-a.points)[0]:undefined
  return <header className={'verdict'+(winner?' victory':' closed')+(runner?' versus':'')}>
    <div className="verdictGlow"/>
    {focus&&<div className="lead"><Alien portrait index={focus.avatar} pose={resultPose(focus,!!winner)}/></div>}
    <div className="verdictText">
      <div className="eyebrow">{winner?<Trophy/>:<Flag/>}Manche {room.round} · {theme(room.topic)?.label}</div>
      <h1>{winner?<><DisplayName name={winner.name}/> {solo?'a trouvé les 10 !':'remporte la manche !'}</>:room.passed?'Manche passée':'Fin de la manche'}</h1>
      {winner?<div className="prizeLine"><strong>{winner.points} pts</strong>
        <span><Timer/>{time(winner.elapsed,true)}</span></div>:
        room.mode==='solo'&&me?<p>{me.count} / {GOAL} réponses · {me.points} pts</p>:
        <p>Personne n’a trouvé les {GOAL} réponses.</p>}
    </div>
    {runner&&<div className="runner"><Alien portrait index={runner.avatar} pose="sad"/><b><DisplayName name={runner.name}/></b></div>}
  </header>
}

// Une répétition privée dans les règles, sans créer de salon ni toucher aux points.
const samples:[string,SignalKind,Expression][]=[
  ['Bonne réponse','correct','yes'],['Erreur','wrong','wrong'],['Doublon','unsure','think'],
  ['Très rare','jackpot','wow'],['Victoire','win','win'],['Défaite','giveup','sad']
]
export function Rehearsal({index,show}:{index:number,show:Show}){
  const [sample,setSample]=useState<{n:number,serial:number}>()
  const [speaker,setSpeaker]=useState(0)
  const pair=[index,index===1?0:1]
  const choice=sample&&samples[sample.n]
  const kind=choice?.[1]
  const cue=kind&&sample?{kind,at:sample.serial}:undefined
  const mood=cue&&response(cue)
  const impact=useImpact(kind,sample?.serial)
  return <section className="rehearsal" aria-labelledby="sampleLabel">
    <h3 id="sampleLabel" className="eyebrow"><Sparkles size={16}/>Teste les réactions</h3>
    <div className="demoSet" ref={impact} data-kind={kind}>
      <div className="discoFan"/>
      <div className="demoTop">
        <div className="demoSwitch" role="group" aria-label="Qui buzze ?">
          {pair.map((id,n)=><button type="button" key={id} aria-pressed={speaker===n}
            aria-label={'Faire buzzer '+cast[id].name} onClick={()=>{
              if(n!==speaker){show.sound.stop();setSpeaker(n);setSample(undefined)}
            }}>{cast[id].name}</button>)}
        </div>
        <SoundButton show={show}/>
      </div>
      <div className="demoActors">
        {pair.map((id,n)=>{
          const talks=n===speaker
          const watch:Observer|undefined=!talks&&mood&&sample?
            {key:'demo'+sample.serial,mood,axis:'e',close:false,delay:36}:undefined
          return <div key={id} className="demoActor">
            <Buzzer avatar={id} name={cast[id].name} small right={n===1} watch={watch}
              pose={talks?choice?.[2]:undefined} cue={talks?cue:undefined} sound={talks?show.sound:undefined}
              resultSound={kind==='win'?'champion':kind} company={show.sound} reaction={talks?mood:undefined}/>
            {talks&&sample&&verdict(kind)==='green'&&<Sparks key={sample.serial}/>}
          </div>
        })}
      </div>
    </div>
    <p className="demoHint">Choisis qui buzze et regarde la réaction de son adversaire.</p>
    <div className="demoKeys">
      {samples.map(([label,action],i)=><button type="button" key={label} data-verdict={verdict(action)} aria-pressed={sample?.n===i} onClick={()=>{
        show.sound.stop()
        if(action==='giveup')show.sound.play('defeat')
        setSample(s=>({n:i,serial:1+(s?.serial??0)}))
      }}>{label}</button>)}
    </div>
  </section>
}
