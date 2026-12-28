import {memo,useEffect,useRef,useState,type CSSProperties} from 'react'
import {Check,X} from 'lucide-react'
import {cast} from '../game/cast.ts'
import type {Expression,SignalKind} from '../game/show.ts'
import {contactMs,holdMs,releaseMs,lampMs,movement,press,verdict,type Attempt} from '../game/buzzer.ts'
import {Alien,Nameplate} from './Characters'
import {Watch} from './Watch'
import type {Mood,Observer} from '../game/attention.ts'
import type {ShowSound,Sound} from './showAudio'

type Props={
  avatar:number,name:string,right?:boolean,small?:boolean,pose?:Expression,
  cue?:{kind:SignalKind,at:number},attempt?:Attempt,sound?:ShowSound,
  resultSound?:Sound,watch?:Observer,company?:ShowSound,reaction?:Mood
}
const idle={frame:0,down:false,on:false,hit:false,key:''}

// Une seule horloge pour la main, le poussoir mécanique et le son.
// En attente du serveur, pas de minuterie en boucle ni de feu anticipé.
function usePress({cue,attempt,sound,resultSound,company,reaction}:Props){
  const strike=press(cue,attempt)
  const key=strike?.key,light=strike?.light
  const [pose,setPose]=useState(idle)
  const run=useRef({key:'',start:0,answered:Infinity,clack:false,heard:false})
  useEffect(()=>{
    if(!key){
      run.current.key=''
      return
    }
    const now=performance.now()
    if(run.current.key!==key)run.current={key,start:now,answered:Infinity,clack:false,heard:false}
    const take=run.current
    if(light&&take.answered===Infinity)take.answered=now-take.start
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const lit=Math.max(contactMs,take.answered)
    let raf=0,timer=0
    function step(){
      const age=performance.now()-take.start
      const state=movement(age,take.answered,reduced)
      if(!take.clack&&age>=contactMs){
        take.clack=true
        if(resultSound!=='rival')sound?.play('press')
      }
      if(state.on&&!take.heard){
        take.heard=true
        if(resultSound)sound?.play(resultSound)
        if(reaction==='shock'||reaction==='laugh')company?.audience(reaction)
      }
      const hit=take.heard
      setPose(old=>old.key===key&&old.frame===state.frame&&old.on===state.on&&old.hit===hit?
        old:{...state,key:key!,hit})
      if(state.down&&lit===Infinity)return
      if(age<lit+holdMs+releaseMs)raf=requestAnimationFrame(step)
      else if(state.on)timer=window.setTimeout(step,Math.ceil(lit+lampMs-age))
    }
    raf=requestAnimationFrame(step)
    return ()=>{cancelAnimationFrame(raf);window.clearTimeout(timer)}
  },[key,light,sound,resultSound,attempt?.id,company,reaction])
  return {...(pose.key===key?pose:idle),light:pose.key===key&&pose.on?light:undefined}
}

const lights=['up-green','down-green','up-red','down-red']
// Charger les textures communes dès le décompte. Même une première
// réponse très rapide peut ainsi s'afficher sans fenêtre vide.
export function ReadyDesk({avatars}:{avatars:number[]}){
  const ids=avatars.map(i=>cast[i]?.id??cast[0].id).join(',')
  useEffect(()=>{
    const files=['up-aqua','down-aqua',...lights,...ids.split(',')]
    if(ids.includes(','))files.push('up-rose','down-rose')
    const art=files.map(id=>{
      const image=new Image()
      image.src='./buzzer/'+id+'.webp'
      return image
    })
    if(ids.split(',').length===2&&!(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData){
      for(const id of ids.split(',')){
        const pic=new Image()
        pic.fetchPriority='low'
        pic.src='./cast/watch/'+id+'/'+(window.matchMedia('(min-width: 941px)').matches?'close':'e')+'.webp'
        art.push(pic)
      }
    }
    return ()=>{art.length=0}
  },[ids])
  return null
}

export const Buzzer=memo(function Buzzer(props:Props){
  const {avatar,name,right,small,pose,cue}=props
  const actor=cast[avatar]??cast[0]
  const {frame,down,light,hit,key}=usePress(props)
  const color=right?'rose':'aqua'
  const src=(down?'down-':'up-')+(light??color)
  // Le bras qui buzze est aussi celui qui lève le trophée.
  const showPose=!verdict(cue?.kind)||hit&&(pose==='win'?!frame:!down)
  const behind=frame<=3||frame>=13
  const lean=frame?frame<7?'wind':frame<=8?'strike':'return':undefined
  return <div className={'act liveDesk '+(right?'right':'left')} data-lamp={light} data-down={down||undefined}
    data-motion={lean} data-frame={frame||undefined}>
    <div className="figurine">
      <Alien index={avatar} portrait motion={small?'mini':'stage'} pose={showPose?pose:undefined} stamp={showPose?cue?.at:undefined}/>
      {props.watch&&!frame&&<Watch key={props.watch.key} id={actor.id} view={props.watch}/>}
      <div className="switchHousing" aria-hidden="true">
        {['up-'+color,'down-'+color,...lights].map(id=>
          <img alt="" key={id} src={'./buzzer/'+id+'.webp'} data-visible={src===id||undefined}
            width="840" height="464" draggable={false} decoding="sync"/>
        )}
        {light&&<div className="bloom" key={key}/>}
      </div>
      <div className="forearm" data-back={behind||undefined} aria-hidden="true">
        <span><img src={'./buzzer/'+actor.id+'.webp'} width="4096" height="256" alt="" draggable={false}
          decoding="sync" style={{'--cell':Math.max(0,frame-1)} as CSSProperties}/></span>
      </div>
    </div>
    <Nameplate label={name}/>
    {light&&<span key={key} className="answerLamp" role="img" aria-label={light==='green'?'Réponse validée':'Réponse refusée'}>
      {light==='green'?<Check strokeWidth={4}/>:<X strokeWidth={4}/>}
    </span>}
  </div>
})
