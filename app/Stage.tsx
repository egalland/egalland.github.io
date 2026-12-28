import {memo, useEffect, useRef} from 'react'

// La lyre et la tête partagent le même axe mécanique dans les deux rendus.
// Le faisceau suit la lentille, y compris pendant les changements de plan.
function Projector({pink=false,side=false}:{pink?:boolean,side?:boolean}){
  const image=useRef<HTMLImageElement>(null)
  const still=pink?'./studio/pink.webp':'./studio/cyan.webp'
  useEffect(()=>{
    const node=image.current
    if(!node||(navigator as Navigator & {connection?:{saveData?:boolean}}).connection?.saveData)return
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)')
    const pending=new Image()
    pending.fetchPriority='low'
    const update=()=>{
      if(reduced.matches){
        pending.onload=null
        node.src=still
        delete node.dataset.tilt
        return
      }
      pending.onload=()=>{
        node.src=pending.src
        node.dataset.tilt='play'
      }
      pending.src=still.replace('.webp','-tilt.webp')
    }
    reduced.addEventListener('change',update)
    update()
    return ()=>{
      reduced.removeEventListener('change',update)
      pending.onload=null
    }
  },[still])
  return <div className={'rig '+(pink?'hot':'cool')+(side?' wing':'')}>
    <img className="yoke" width="384" height="384" alt="" src="./studio/support.webp"/>
    <div className="pivot">
      <div className="barrel"><img ref={image} width="512" height="512" alt="" src={still}/></div>
      <div className="lightPath"><i/></div>
      <span className="lens"/>
    </div>
  </div>
}

function Audience({east=false}:{east?:boolean}){
  return <div className={'frontRow'+(east?' east':'')}>
    {(east?['b','a','b','a']:['a','b','a','b']).map((model,i)=>
      <img key={i} alt="" width="264" height="264" src={'./studio/fan-'+model+'.webp'} fetchPriority="low"/>
    )}
  </div>
}

const dust=Array.from({length:34},(_,i)=>({
  left:(i*37+7)%100+'%',top:(i*i*23+i*47+7)%66+9+'%',
  animationDelay:-(i*7%53)/10+'s',animationDuration:4+(i*17%27)/10+'s'
}))

export const Stage=memo(function Stage({show}:{show:boolean}){
  return <div className={'stage-bg'+(!show?' dim':'')} aria-hidden="true">
    <picture>
      <source media="(orientation: portrait)" srcSet="./studio/vertical.webp"/>
      <img width="2560" height="1440" src="./studio/arena.webp" alt="" fetchPriority="high"/>
    </picture>
    <div className="skyDust">{dust.map((style,i)=><i key={i} style={style}/>)}</div>
    <Projector/><Projector pink/><Projector side/><Projector pink side/>
    <div className="floorGlow"/>
    <div className="stageWash"/>
    <Audience/><Audience east/>
  </div>
})
