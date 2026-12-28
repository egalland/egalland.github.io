import {memo, useEffect, useRef} from 'react'

const poster='./studio/logo.webp'

// L’enseigne reste lisible dès la première image. Les petites enseignes du
// salon restent fixes pour ne pas distraire les joueurs pendant la saisie.
export const Brand=memo(function Brand({small=false}:{small?:boolean}){
  const image=useRef<HTMLImageElement>(null)
  useEffect(()=>{
    const target=image.current
    if(!target||small||(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData)return
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)')
    const mobile=window.matchMedia('(max-width: 740px)')
    let pending:HTMLImageElement|undefined
    const update=()=>{
      if(pending)pending.onload=null
      target.removeAttribute('data-pulse')
      if(motion.matches){
        target.src=poster
        return
      }
      const loop=new Image()
      pending=loop
      loop.onload=()=>{
        target.src=loop.src
        target.dataset.pulse='on'
      }
      loop.src=mobile.matches?'./studio/pulse-mini.webp':'./studio/pulse.webp'
    }
    motion.addEventListener('change',update)
    mobile.addEventListener('change',update)
    update()
    return ()=>{
      motion.removeEventListener('change',update)
      mobile.removeEventListener('change',update)
      if(pending)pending.onload=null
    }
  },[small])
  return <span className={small?'logo small':'logo'}>
    <img ref={image} alt="Green Room" src={poster} width="1664" height="852"
      draggable={false} fetchPriority={small?'auto':'high'}/>
    {!small&&<span className="orbitGlints" aria-hidden="true"><i/><i/><i/></span>}
  </span>
})
