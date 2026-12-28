import {memo, useEffect, useRef, useState, type CSSProperties} from 'react'
import {Clock3, Crown, Flag, Gem, Sparkles, Timer, Trophy, Volume2, VolumeX, Zap} from 'lucide-react'
import {Alien, Podium, DisplayName} from './Characters'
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
  const results=room.phase==='results'
  const line=room.round+'-'+room.phase
  const fireworks=results?reveal&&!!winner:cue?.kind==='win'||cue?.kind==='jackpot'||cue?.kind==='finish'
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
    <div className="readyBanner">{room.players.find(p=>p.id===room.me)?.status==='waiting'?'En spectateur':'À vos claviers !'}</div>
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

function Performer({player,other=false,cue}:{player:Participant,other?:boolean,cue?:Moment}){
  const pose=playPose(player,cue)
  return <div className={'performer'+(other?' other':'')+(player.rank===1?' first':'')} data-kind={cue?.kind}>
    <div className="halo"/>
    <Alien portrait index={player.avatar} pose={pose} stamp={player.rank===1?undefined:cue?.at}/>
    {cue&&<FlashBadge key={cue.at} cue={cue}/>}
    {cue&&['wow','win','yes'].includes(pose??'')&&<Sparks key={'s'+cue.at}/>}
    <div className="nameStrip" title={player.name}>
      {player.rank===1&&<Crown/>}<b><DisplayName name={player.name}/></b>
      {other&&player.status!=='waiting'&&<span>{player.rank===1?'1er':player.count+'/10'}</span>}
    </div>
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

export function GameMarquee({room,me,show,stamp}:{room:View,me:Participant,show:Show,stamp:string}){
  const {live,cue}=show
  const others=room.players.filter(p=>p.id!==me.id&&p.status!=='waiting'&&p.status!=='left')
  const recent=live.filter(c=>others.some(p=>p.id===c.playerId))
  const rivalEvent=recent.find(c=>c.kind==='win')??recent[0]
  const rival=others.find(p=>p.id===rivalEvent?.playerId)??others.sort((a,b)=>b.points-a.points)[0]
  const topic=theme(room.topic)!
  const impact=useImpact(cue?.kind,cue?.at)
  return <>
    <div className="broadcastHead" ref={impact}>
      <Performer player={me} cue={live.find(c=>c.playerId===me.id)}/>
      <div className="broadcastTitle">
        <div className="gameHeading">
          <span className="eyebrow">Manche {room.round}</span>
          <b className="timer"><Clock3 size={16}/>{stamp}</b>
        </div>
        <h1>{topic.label}</h1>
      </div>
      {rival?<Performer key={rival.id} player={rival} other cue={rivalEvent}/>:
      <div className="soloDial" style={{'--filled':me.count*36+'deg'} as CSSProperties}>
        <span><Trophy/><strong key={me.points}>{me.points}</strong><b>points</b></span>
      </div>}
    </div>
    <p className="hint">{rivalEvent?.kind==='win'&&rival?
      <strong className="raceResult" role="status"><Crown/>{rival.name} a trouvé les 10 !</strong>:topic.hint}</p>
  </>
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
  const choice=sample&&samples[sample.n]
  const kind=choice?.[1]
  const impact=useImpact(kind,sample?.serial)
  return <section className="rehearsal" aria-labelledby="sampleLabel">
    <h3 id="sampleLabel" className="eyebrow"><Sparkles size={16}/>Teste les réactions</h3>
    <div className="demoSet" ref={impact} data-kind={kind}>
      <div className="discoFan"/>
      <Alien portrait index={index} pose={choice?.[2]} stamp={sample?.serial}/>
      {sample&&kind&&<>
        {kind!=='wrong'&&kind!=='unsure'&&kind!=='giveup'&&<Sparks key={sample.serial}/>}
        <div className="demoCaption" key={sample.serial+'caption'}>{choice?.[0]}</div>
      </>}
      <SoundButton show={show}/>
    </div>
    <div className="demoKeys">
      {samples.map(([label,action],i)=><button type="button" key={label} aria-pressed={sample?.n===i} onClick={()=>{
        show.sound.stop()
        show.sound.play(action==='win'?'champion':action==='giveup'?'defeat':action)
        setSample(s=>({n:i,serial:1+(s?.serial??0)}))
      }}>{label}</button>)}
    </div>
  </section>
}
