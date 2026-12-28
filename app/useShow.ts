import {useCallback, useEffect, useRef, useState} from 'react'
import {moments, remaining, focusMoment, roundId, finale, type Moment} from '../game/show.ts'
import type {View} from '../game/themes.ts'
import {ShowSound} from './showAudio'

export function useShow(room:View|null,clock:number){
  const [sound]=useState(()=>new ShowSound())
  const [enabled,setEnabled]=useState(true)
  const [events,setEvents]=useState<Moment[]>([])
  const [onAir,setOnAir]=useState('')
  const beat=useRef(0)
  const hiddenAt=useRef(0)
  const count=room?.phase==='playing'?remaining(room.start,clock):0
  useEffect(()=>{
    if(!onAir)return
    const timer=window.setTimeout(()=>setOnAir(''),3200)
    return ()=>window.clearTimeout(timer)
  },[onAir])
  useEffect(()=>{
    const updatePreference=()=>{
      try{
        const value=localStorage.getItem('gr-sound')!=='off'
        sound.enable(value)
        setEnabled(value)
      }catch{}
    }
    const storage=(e:StorageEvent)=>{if(e.key==='gr-sound')updatePreference()}
    window.addEventListener('storage',storage)
    queueMicrotask(updatePreference)
    const unlock=()=>sound.unlock()
    const quiet=()=>{
      if(document.hidden){hiddenAt.current=Date.now();sound.stop();setEvents([]);setOnAir('')}
      else hiddenAt.current=Date.now()
    }
    const gestures=['pointerdown','pointerup','touchend','keydown','click']
    gestures.forEach(k=>document.addEventListener(k,unlock,true))
    document.addEventListener('visibilitychange',quiet)
    return ()=>{
      window.removeEventListener('storage',storage)
      gestures.forEach(k=>document.removeEventListener(k,unlock,true))
      document.removeEventListener('visibilitychange',quiet)
      sound.dispose()
    }
  },[sound])
  function toggle(){
    const value=!enabled
    setEnabled(value)
    sound.enable(value)
    if(value)sound.unlock(true)
    try{localStorage.setItem('gr-sound',value?'on':'off')}catch{}
  }

  // Le serveur a confirmé la modification. Enregistrer les gestes dans la
  // même mise à jour React que les scores, sans attendre la trame suivante.
  const receive=useCallback((before:View|null,room:View|null,clock:number)=>{
    if(!room){
      sound.stop()
      setEvents([])
      setOnAir('')
      beat.current=0
      return
    }
    const count=room.phase==='playing'?remaining(room.start,clock):0
    const canPlay=!document.hidden&&Date.now()-hiddenAt.current>430
    const transition=!before||before.phase!==room.phase||roundId(room)!==roundId(before)
    if(transition){
      sound.stop()
      setEvents([])
      beat.current=count
      const entering=!!before&&before.me===room.me&&canPlay
      setOnAir(entering?roundId(room)+room.phase:'')
      if(room.phase==='lobby'&&canPlay)sound.play('join')
      if(room.phase==='playing'&&count>0&&canPlay){
        sound.play('reveal')
        sound.play('tick')
        sound.drum(room.start-clock)
      }
      if(entering&&room.phase==='results')sound.play(finale(room))
    }else if(before!==room&&canPlay){
      const incoming=moments(before,room,clock)
      if(incoming.length){
        // Ne pas remonter les portraits qui n'ont pas changé en même temps.
        setEvents(old=>[...incoming,...old.filter(c=>c.until>clock&&!incoming.some(m=>m.playerId===c.playerId))])
        const cue=focusMoment(incoming,room.me)
        if(cue)sound.play(cue.playerId===room.me?cue.kind:'rival')
      }
      if(room.phase==='lobby'){
        if(room.players.length>before.players.length)sound.play('join')
        else if(before.selection!==room.selection)sound.play('select')
      }
    }
  },[sound])

  useEffect(()=>{
    if(room?.phase==='playing'&&count<beat.current){
      if(!document.hidden&&Date.now()-hiddenAt.current>430&&clock-room.start<400)sound.play(count?'tick':'go')
      beat.current=count
    }
  },[clock,room,count,sound])

  const live=room?.phase==='playing'?events.filter(c=>c.until>clock):[]
  const cue=room?focusMoment(live,room.me):undefined
  const winner=room?.players.find(p=>p.rank===1)
  const started=room?.phase==='playing'&&clock>=room.start&&clock-room.start<715
  const reveal=!!room&&onAir===roundId(room)+room.phase
  return {enabled,toggle,sound,count,live,cue,started,reveal,winner,receive}
}

export type Show=ReturnType<typeof useShow>
