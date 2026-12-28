import {memo,useEffect,useRef,useState} from 'react'
import {bearing,observerFrame,type Gaze,type Observer} from '../game/attention.ts'
import {cast} from '../game/cast.ts'
import {contactMs} from '../game/buzzer.ts'

const conserve=()=>(navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData
const url=(id:string,view:Gaze)=>'./cast/watch/'+id+'/'+(view.close?'close':view.axis)+'.webp'

// Le plateau change de grille à l'ouverture du clavier. Les mesures sont
// prises sur les pupitres fixes, jamais sur une partie animée du visage.
export function useSightlines(avatars:number[]){
  const stage=useRef<HTMLDivElement>(null)
  const [lines,setLines]=useState<Gaze[][]>([])
  const roster=avatars.map(i=>cast[i]?.id??cast[0].id).join(',')
  useEffect(()=>{
    const root=stage.current
    const names=roster.split(',')
    if(!root||names.length<2)return
    const stations=Array.from(root.querySelectorAll<HTMLElement>('.station'))
      .sort((a,b)=>Number(a.dataset.place)-Number(b.dataset.place))
    const warm=new Map<string,HTMLImageElement>()
    let signature=''
    const measure=()=>{
      const centers=stations.map(el=>{
        const {left,top,width}=el.getBoundingClientRect()
        return {x:left+width/2,y:top+width*.42,width,right:el.dataset.side==='right'}
      })
      const layout=centers.map(p=>centers.map(q=>bearing(p,q)))
      const key=layout.map(row=>row.map(g=>g.close?'close':g.axis).join(' ')).join('/')
      if(key===signature)return
      signature=key
      setLines(layout)
      if(conserve())return
      // Un seul angle préchargé par candidat, celui tourné vers mon pupitre.
      // Les autres angles ne sont téléchargés qu'en cas de besoin.
      layout.forEach((row,n)=>{
        const src=url(names[n],row[n?0:1])
        if(warm.has(src))return
        const image=new Image()
        image.fetchPriority='low'
        image.src=src
        warm.set(src,image)
      })
    }
    const observer=new ResizeObserver(measure)
    stations.forEach(node=>observer.observe(node))
    window.addEventListener('resize',measure)
    measure()
    return ()=>{
      observer.disconnect()
      window.removeEventListener('resize',measure)
      warm.clear()
    }
  },[roster])
  return {stage,lines}
}

// Cette horloge démarre au même rendu React que le buzzer. La réception
// du verdict fait évoluer le geste en cours sans relancer le pivot de tête.
export const Watch=memo(function Watch({id,view}:{id:string,view:Observer}){
  const film=useRef<HTMLSpanElement>(null)
  const actor=useRef<HTMLImageElement>(null)
  const take=useRef({started:-1,confirmed:view.mood?0:Infinity,late:view.late??0})
  const {mood,delay,axis,close}=view
  const src=url(id,view)
  useEffect(()=>{
    const clip=film.current,image=actor.current
    if(!clip||!image)return
    const start=performance.now()
    const run=take.current
    if(run.started===-1)run.started=start-run.late
    // Un candidat occupé à buzzer au début du geste ne doit pas se
    // retourner à contretemps si la scène est déjà presque terminée.
    if(run.late>500)return
    if(mood&&run.confirmed===Infinity)run.confirmed=start-run.started
    const still=conserve()||window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const reveal=Math.max(run.confirmed,contactMs)+51+delay
    let frame=-2,timer=0
    function step(){
      const age=performance.now()-run.started
      const next=observerFrame(age,run.confirmed,mood,delay,still)
      if(next!==frame){
        frame=next
        if(frame<0){
          delete clip!.dataset.frame
          delete clip!.dataset.mood
        }else{
          clip!.dataset.frame=String(frame)
          clip!.dataset.mood=frame>=14?'shock':frame>=8?'laugh':frame>=5?'approve':'watch'
          image!.style.transform='translate('+(-20*(frame%5))+'%,'+(-25*Math.floor(frame/5))+'%)'
        }
      }
      if(next<0&&age>=delay||!mood&&frame===4)return
      const nextTick=age<delay?delay-age:still&&age<reveal?reveal-age:still?75:22
      timer=window.setTimeout(step,Math.max(1,Math.ceil(nextTick)))
    }
    step()
    return ()=>window.clearTimeout(timer)
  },[mood,delay,axis,close])
  return <span className="watch" ref={film} aria-hidden="true" data-axis={axis}>
    <img key={src} ref={actor} src={src} width={close?1920:1120} height={close?1536:896}
      alt="" draggable={false} decoding="sync" onLoad={e=>{e.currentTarget.dataset.ready='true'}}/>
  </span>
})
