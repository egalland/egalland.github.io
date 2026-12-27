import { useEffect, useRef, type CSSProperties } from 'react'
import { Check, LayoutGrid } from 'lucide-react'
import { cast } from '../game/cast.ts'

type AlienProps = { index: number, portrait?: boolean }
export function Alien({index,portrait=false}: AlienProps) {
  const who = cast[index] ?? cast[0]
  return <span className={portrait?'alien portrait':'alien badge'} aria-hidden="true">
    <img src={'/cast/'+who.id+'.webp'} width="960" height="960" alt="" decoding="sync" draggable={false}/>
  </span>
}
export function Podium({index,nickname='',right=false}: {index:number,nickname?:string,right?:boolean}) {
  const character=cast[index]??cast[0]
  const label=nickname.trim()||character.name
  const nameplate=useRef<SVGTextElement>(null)
  useEffect(()=>{
    const text=nameplate.current
    if(!text)return
    const fit=()=>{
      if(nameplate.current!==text)return
      const ratio=Math.min(1,280/Math.max(1,text.getComputedTextLength()))
      text.setAttribute('transform','translate(150 0) scale('+ratio+' 1) translate(-150 0)')
    }
    fit()
    void document.fonts.ready.then(fit)
  },[label])
  return <div className={'act '+(right?'right':'left')}>
    <div className="figurine">
      <Alien key={character.id} index={index} portrait/>
      <img alt="" className="desk" width="960" height="576" src={right?'/cast/rose.webp':'/cast/aqua.webp'} draggable={false}/>
    </div>
    <svg className="plate" viewBox="0 0 300 82" aria-hidden="true">
      <text ref={nameplate} x="150" y="61" fill="currentColor" textAnchor="middle" fontFamily="Fredoka" fontWeight="650" fontSize="58">{label}</text>
    </svg>
  </div>
}

export function CharacterButton({index,open,disabled}: {index:number,open:()=>void,disabled:boolean}) {
  // Préparer les portraits à basse priorité pendant la saisie du pseudo.
  useEffect(()=>{
    if((navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData)return
    const photos=cast.map(({id})=>{
      const photo=new Image()
      photo.fetchPriority='low'
      photo.src='/cast/'+id+'.webp'
      return photo
    })
    return ()=>{photos.length=0}
  },[])
  return <button type="button" className="pickAlien" disabled={disabled} onClick={open} aria-haspopup="dialog">
    <Alien index={index} portrait/>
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
          <Alien index={i} portrait/>
          {active&&<span className="castCheck"><Check strokeWidth={3.5} size={16}/></span>}
          <span className="castLabel">{name}</span>
          {occupied&&<span className="reserved">Déjà pris</span>}
        </button>
      })}
    </div>
  </>
}
