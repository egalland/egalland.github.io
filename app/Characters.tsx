import { memo, useEffect, useRef, type CSSProperties } from 'react'
import { Check, LayoutGrid } from 'lucide-react'
import { cast } from '../game/cast.ts'
import type {Expression} from '../game/show.ts'

const savingData=()=>(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData
const sheet=(id:string,pose:Expression)=>'./cast/reactions/'+id+'/'+pose+'.webp'
const frames:Record<Expression,number>={yes:12,think:12,wrong:12,wow:16,win:16,sad:16}

// Certaines planches sont déjà en cache HTTP mais pas encore décodées.
// Attendre leur premier rendu évite une image vide à la place du personnage.
async function showReaction(img:HTMLImageElement){
  try{await img.decode()}catch{if(!img.naturalWidth)return}
  if(!img.isConnected)return
  img.dataset.grid=img.naturalHeight>=1200?'large':'strip'
  img.dataset.ready=savingData()?'still':'play'
}

const closeSheet=(id:string,pose:Expression)=>'./cast/close/'+id+'/'+pose+'.webp'
const wideStage='(min-width: 941px)'

export function PrepareCast({index}:{index:number}){
  useEffect(()=>{
    if(savingData())return
    const images=(Object.keys(frames) as Expression[]).map(pose=>{
      const pic=new Image()
      pic.fetchPriority='low'
      pic.src=sheet(cast[index].id,pose)
      return pic
    })
    return ()=>{images.length=0}
  },[index])
  return null
}

type AlienProps = { index: number, portrait?: boolean, motion?: 'stage'|'mini'|'still',pose?:Expression, stamp?:number }
export const Alien=memo(function Alien({index,portrait=false,motion='mini',pose,stamp}: AlienProps) {
  const who = cast[index] ?? cast[0]
  const poster='./cast/'+who.id+'.webp'
  const image=useRef<HTMLImageElement>(null)

  // Le portrait initial reste visible pendant le chargement de la boucle.
  // Seuls les deux grands pupitres ont besoin de la version haute définition.
  useEffect(()=>{
    const node=image.current
    if(!node||motion==='still'||savingData())return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    const desktop=window.matchMedia('(min-width: 741px)')
    let visible=!('IntersectionObserver' in window)
    let pending:HTMLImageElement|undefined
    const update=()=>{
      const size=motion==='stage'&&desktop.matches?'stage':'mini'
      const src='./cast/'+size+'/'+who.id+'.webp'
      if(pending) pending.onload=null
      if(reduced.matches||!visible){
        if(node.getAttribute('src')!==poster)node.src=poster
        return
      }
      if(node.getAttribute('src')===src)return
      const loop=new Image()
      pending=loop
      loop.fetchPriority=motion==='stage'?'auto':'low'
      loop.onload=()=>{node.src=src}
      loop.src=src
    }
    const observer=visible?null:new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      update()
    })
    observer?.observe(node)
    reduced.addEventListener('change',update)
    if(motion==='stage')desktop.addEventListener('change',update)
    update()
    return ()=>{
      observer?.disconnect()
      reduced.removeEventListener('change',update)
      desktop.removeEventListener('change',update)
      if(pending)pending.onload=null
      node.src=poster
    }
  },[motion,poster,who.id])
  return <span className={portrait?'alien portrait':'alien badge'} aria-hidden="true" data-pose={pose}>
    <img key={who.id} className="idleAlien" ref={image} src={poster} width="960" height="960" alt="" decoding="async" draggable={false}/>
    {pose&&<span key={who.id+pose+String(stamp)} className="reactionFilm" style={{'--cells':frames[pose]} as CSSProperties}>
      <picture style={{'--rows':frames[pose]/4} as CSSProperties}>
        {motion==='stage'&&<source media={wideStage} srcSet={closeSheet(who.id,pose)}/>}
        <img src={sheet(who.id,pose)} width={frames[pose]*(pose==='win'?256:208)} height={pose==='win'?256:208}
          onLoad={e=>void showReaction(e.currentTarget)} alt="" decoding="sync" draggable={false}/>
      </picture>
    </span>}
  </span>
})
// Préserve le pseudo entier même lorsque plusieurs pupitres se partagent
// la largeur. L’élément intérieur garde sa largeur typographique naturelle.
export const DisplayName=memo(function DisplayName({name}:{name:string}){
  const inner=useRef<HTMLElement>(null)
  useEffect(()=>{
    const text=inner.current
    const box=text?.parentElement
    if(!text||!box)return
    const fit=()=>{
      if(inner.current!==text||!box.clientWidth)return
      const x=Math.min(1,(box.clientWidth-1)/Math.max(text.offsetWidth,1))
      text.style.transform='scale('+x+','+Math.max(.76,Math.sqrt(x))+')'
    }
    fit()
    const observer=new ResizeObserver(fit)
    observer.observe(box)
    observer.observe(text)
    return ()=>observer.disconnect()
  },[name])
  return <span className="displayName" title={name}><bdi ref={inner}>{name}</bdi></span>
})

export function Podium({index,nickname='',right=false}: {index:number,nickname?:string,right?:boolean}) {
  const character=cast[index]??cast[0]
  const label=nickname.trim()||character.name
  return <div className={'act '+(right?'right':'left')}>
    <div className="figurine">
      <Alien key={character.id} index={index} portrait motion="stage"/>
      <img alt="" className="desk" width="1050" height="580" src={right?'./studio/rose.webp':'./studio/aqua.webp'} draggable={false}/>
    </div>
    <Nameplate label={label}/>
  </div>
}

export const Nameplate=memo(function Nameplate({label}:{label:string}){
  const nameplate=useRef<SVGTextElement>(null)
  useEffect(()=>{
    const text=nameplate.current
    if(!text)return
    const fit=()=>{
      if(nameplate.current!==text)return
      const ratio=Math.min(1,289/Math.max(1,text.getComputedTextLength()))
      // Les pseudos longs gardent leurs proportions et leur ligne médiane.
      const height=Math.max(.76,Math.sqrt(ratio))
      text.setAttribute('transform','translate(150 41) scale('+ratio+' '+height+') translate(-150 -41)')
    }
    fit()
    void document.fonts.ready.then(fit)
  },[label])
  return <svg className="plate" viewBox="0 0 300 82" aria-hidden="true">
    <text ref={nameplate} x="150" y="60" fill="currentColor" textAnchor="middle" fontFamily="Russo One, sans-serif" fontWeight="400" fontSize="56">{label}</text>
  </svg>
})

export function CharacterButton({index,open,disabled}: {index:number,open:()=>void,disabled:boolean}) {
  // Préparer les portraits à basse priorité pendant la saisie du pseudo.
  useEffect(()=>{
    if(savingData())return
    const photos=cast.map(({id})=>{
      const photo=new Image()
      photo.fetchPriority='low'
      photo.src='./cast/'+id+'.webp'
      return photo
    })
    return ()=>{photos.length=0}
  },[])
  return <button type="button" className="pickAlien" disabled={disabled} onClick={open} aria-haspopup="dialog">
    <Alien index={index} portrait motion="still"/>
    <span className="pickText"><small>Ton alien</small><strong>{cast[index]?.name}</strong></span>
    <span className="change"><LayoutGrid size={18} strokeWidth={2.6}/>Changer</span>
  </button>
}

type GalleryProps = {
  index:number, taken:number[], select:(index:number)=>void,
  busy:boolean, error:string
}

export function Gallery({index,taken,select,busy,error}:GalleryProps) {
  return <>
    {error&&<p role="alert" className="err">{error}</p>}
    <div className="gallery" aria-label="Personnages disponibles">
      {cast.map(({id,name,light,dark},i)=>{
        const occupied=taken.includes(i)
        const active=index===i&&!occupied
        return <button key={id} type="button" aria-pressed={active} disabled={occupied||busy}
          style={{'--day':light,'--dusk':dark} as CSSProperties}
          className={'castCard'+(active?' selected':'')+(occupied?' occupied':'')}
          onClick={()=>select(i)}>
          <Alien index={i} portrait motion={occupied?'still':'mini'}/>
          {active&&<span className="castCheck"><Check strokeWidth={3.5} size={16}/></span>}
          <span className="castLabel">{name}</span>
          {occupied&&<span className="reserved">Déjà pris</span>}
        </button>
      })}
    </div>
  </>
}
