import { useId } from 'react'

const ink='#201335'
export function Star({x,y,r,fill='#ffeb7d',angle=0}:{x:number,y:number,r:number,fill?:string,angle?:number}){
  return <path fill={fill} transform={`translate(${x} ${y}) rotate(${angle}) scale(${r/10})`} d="M0 -10 L2.9 -3.4 10 -2.6 4.7 2 6 9 -0 5.5 -6 9 -4.7 2 -10 -2.6 -2.9 -3.4 Z"/>
}
function Glint({x,y,r,fill='#fff5ae'}:{x:number,y:number,r:number,fill?:string}){
  return <path fill={fill} transform={`translate(${x} ${y}) scale(${r/10})`} d="M0 -13 Q1 -1 10 0 Q1 1 0 13 Q-1 1 -10 0 Q-1 -1 0 -13"/>
}
export function Brand({small=false}:{small?:boolean}){
  const u=useId().replace(/:/g,'')
  return <svg className={small?'logo small':'logo'} role="img" aria-label="Green Room" viewBox="0 0 580 280">
    <defs>
      <linearGradient id={u+'g'} x2="0" y2="100%"><stop stopColor="#ebff81"/><stop offset=".48" stopColor="#b5f932"/><stop offset="1" stopColor="#76de29"/></linearGradient>
      <linearGradient id={u+'w'} x2="0" y2="100%"><stop stopColor="white"/><stop offset=".66" stopColor="#fff8d8"/><stop offset="1" stopColor="#ffd792"/></linearGradient>
    </defs>
    <g transform="rotate(-5 290 145)" strokeLinejoin="round" strokeLinecap="round">
      <g stroke={ink} strokeWidth="8" fill="#ffda40">
        <path d="M77 139 L17 108 31 139 6 148 76 174 51 149Z"/><path d="M505 142 L566 115 550 147 573 155 511 175 529 154Z"/>
      </g>
      <g stroke={ink} strokeWidth="4" fill="#fdf692">
        <Star x={77} y={65} r={22} angle={-15} fill="#ffda3b"/><Star x={503} y={209} r={25} angle={15} fill="#ffda3b"/>
      </g>
      <Glint x={531} y={88} r={14}/><Glint x={46} y={200} r={12}/>
      <g fill="none" strokeLinecap="round">
        {['#1b1031','#ffcc57'].map((col,i)=><path key={i} d="M266 62 L245 22 M299 63 L320 16" stroke={col} strokeWidth={i?5:14}/>)}
        {[245,320].map((x,i)=><circle key={x} cx={x} cy={22-i*6} r="11" stroke={ink} strokeWidth="6" fill="#ffdc54"/>)}
      </g>
      {['GREEN','ROOM'].map((s,i)=><g key={s} transform={i?'translate(291 231) scale(1 1.04)':'translate(288 129)'}>
        {[['#1d1037',26,14],['#1d1037',26,0],[i?'#dd7942':'#329945',13,10],[i?'#efab52':'#58ae30',10,6],['#221333',10,0],[i?'#fff':'#ebff8a',2,0],[`url(#${u+(i?'w':'g')})`,0,2]].map(([fill,sw,dy],j)=><text key={j} stroke={String(fill)} fill={String(fill)} strokeWidth={sw} y={dy} fontSize={i?121:113} fontFamily="Titan" fontWeight={400} style={{fontSynthesis:"none"}} letterSpacing="3" textAnchor="middle" textLength={i?399:433} lengthAdjust="spacingAndGlyphs">{s}</text>)}
      </g>)}
    </g>
  </svg>
}
