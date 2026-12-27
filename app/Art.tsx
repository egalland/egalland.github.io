import { useId } from 'react'

const ink='#201335'
const skins=[
 ['#85f75a','#34bc64','#e1ffa3'],['#c596ff','#9960dd','#f8dbff'],['#56eee2','#29aaa9','#acfff8'],['#ffae46','#f26643','#ffe59b'],['#fc88cd','#da4e97','#ffdbfa'],['#ffe663','#f48d4d','#fffcb1'],['#70caff','#6772df','#cef8ff'],['#bde84b','#72b02b','#ffffff'],['#ff8071','#df406c','#ffd5af'],['#a6acff','#6961cd','#ffe6f4']
]
const clothes=[['#5675e9','#384abb'],['#ff6587','#cb3873'],['#ffd256','#e88334'],['#46d8ba','#308c9b'],['#fc894e','#db3d51'],['#af72ff','#793ec2']]
const hats=[['#ff7850','#dd3d45'],['#ffda44','#e79427'],['#32e4c3','#29a6ad'],['#698dff','#3e3a9c'],['#f472d3','#ab3e95'],['#f9eee2','#ecb386']]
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

function Eyes({mode,look}:{mode:number,look:number}){
  const eye=(x:number,y:number,r:number)=><g key={x} transform={`translate(${x} ${y}) scale(${r/40})`}>
    <ellipse rx="39" ry="43" fill="#d7ccf0" strokeWidth="5"/>
    <ellipse cx="0" cy="-4" rx="36" ry="37" fill="#fffdf4" stroke="none"/>
    <g stroke="none" transform={`translate(${look*9} 3)`}>
      <ellipse rx="23" ry="29" fill={ink}/>
      <path d="M-17 13 Q0 25 17 13 Q1 36 -17 13" fill="#644692"/>
      <circle cx="-7" cy="-11" r="8" fill="white"/><circle cx="7" cy="4" r="3.3" fill="white"/>
    </g>
  </g>
  return <g className="eyes">{mode===1?<>{eye(200,158,55)}<path d="M148 137l-12 -7m21 -10 -9 -12m104 29 12 -7m-21 -10 9 -12" fill="none"/></>:mode===2?<>{eye(141,167,29)}{eye(259,167,29)}{eye(200,152,36)}</>:<>{eye(159,157,40)}{eye(240,157,40)}</>}</g>
}
function Hat({index,look}:{index:number,look:number}){
  const [col,dark]=hats[index]
  return <g transform={`translate(${200-look*23} 86) rotate(${look*-14}) scale(${look} 1)`} fill={col}>
   {index%3===0?<><path d="M-75 3 Q-77 -46 -29 -54 Q23 -65 41 -9 L15 12Z"/><path d="M-73 2Q-72 -33 -46 -42Q-62 -14 -43 1" stroke="none" fill={dark}/><path d="M-73 3Q-6 -19 78 -4Q89 -3 77 5Q42 22 -21 15Z" fill={dark}/><path d="M-59 1Q29 -20 81 -5Q66 9 2 10Z"/><circle cx="-28" cy="-55" r="7" fill={dark}/><g strokeWidth="2"><Star x={-2} y={-30} r={16} fill="#fff9cd"/></g></>:
    index%3===1?<><path d="M-54 -3 L-47 -40 Q-44 -52 -32 -51 L-10 -45 Q-3 -42 8 -47 L26 -51 Q45 -56 47 -39 L52 -4Z"/>
    <path d="M-51 -21Q0 -11 49 -20 L55 1 H-55Z" fill={dark}/><path d="M-79 -5Q-78 -10 -67 -9 Q0 0 66 -10 Q89 -11 75 4 Q57 22 -3 19 Q-75 18 -79 -5Z"/>
    <path d="M43 -13Q45 -33 62 -46Q72 -44 68 -35L54 -13Z" fill="#ff7793"/>
    <path d="M-38 -36L-39 -30" strokeWidth="6" stroke="#fff9b0"/></>:
    <><path d="M-56 -2Q-54 -61 -5 -57Q44 -59 53 -4Z"/><circle cy="-56" r="13" fill="#fff7ca"/><rect x="-65" y="-17" width="130" height="31" rx="14" fill={dark}/>{[-42,-21,0,21,42].map(x=><path key={x} d={`M${x} -7v11`} stroke={col}/>)}</>}
  </g>
}

export function Alien({seed=0,name='',side=0,mode='badge',score=0}:{seed?:number,name?:string,side?:number,mode?:'stage'|'portrait'|'badge',score?:number}){
 const u=useId().replace(/:/g,'')
 const [skin,shade,hi]=skins[seed%10]
 const [cloth,deep]=clothes[Math.floor(seed/10)%6]
 const hat=Math.floor(seed/60)%6
 const shape=seed%3
 const look=side||1
 const stage=mode==='stage'
 const face=['M80 184 Q77 142 110 107 Q119 61 203 60 Q278 62 293 119 Q328 150 318 194 C308 245 269 268 198 269 Q78 266 80 184Z',
 'M90 190 Q93 59 198 57 Q295 57 306 181 Q332 206 306 237 Q299 259 257 255 Q199 285 148 259 Q88 270 82 226 Q74 205 90 190Z',
 'M79 149Q74 67 193 68Q323 67 319 155L308 220Q298 266 202 266Q90 270 86 211Z'][shape]
 const neon=side===-1?'#ff7ac4':'#54f4e3'
 const dark=side===-1?'#b82e8b':'#1378af'
 return <svg viewBox={stage?'0 0 400 610':mode==='portrait'?'35 0 330 363':'55 0 290 286'} className={'alien '+mode} aria-hidden="true">
   <defs>
    <linearGradient id={u+'neon'} x2="0" y2="100%"><stop stopColor={neon}/><stop offset="1" stopColor={dark}/></linearGradient>
    <linearGradient id={u+'panel'} x2="0" y2="100%"><stop stopColor="#7957ac"/><stop offset=".3" stopColor="#39265b"/><stop offset="1" stopColor="#2b2149"/></linearGradient>
    <clipPath id={u+'clip'}><path d={face}/></clipPath>
   </defs>
   <g stroke={ink} strokeWidth={stage?6:7} strokeLinecap="round" strokeLinejoin="round">
    {mode!=='badge'&&<g fill={cloth}>
      <path d="M57 379Q59 283 131 261L204 248 264 260Q335 273 350 378Z"/>
      <path d="M77 329L104 337L118 372H66ZM326 321Q304 323 290 362L345 367Z" fill={deep} stroke="none"/>
      <path d="M106 354L109 322M301 355L296 321"/>
      <path d="M123 270L203 239 274 270L207 371H187Z" fill="#fff6db"/>
      <path d="M160 257L201 298 136 314 122 267ZM235 254L201 298 266 312 275 268Z" fill="#fffdf0" strokeWidth="4"/>
      <path d="M120 262L96 293 128 302 115 317 175 367H194ZM279 264L305 294 278 305 287 320 219 366 204 369Z" fill={deep} strokeWidth="4"/>
      {shape===1?<g fill="#ffc739" strokeWidth="5"><path d="M202 299Q134 243 154 314Q160 337 202 299Q257 342 251 294Q251 257 202 299Z"/><circle cx="201" cy="300" r="14"/></g>:<path d="M181 295L204 281 221 297 210 316 222 365H178L191 316Z" fill="#ff684e" strokeWidth="5"/>}
    </g>}
    {stage&&<g transform={look===1?'':'translate(400 0) scale(-1 1)'}>
      <path d="M110 280C70 283 74 308 48 298L29 333Q72 369 107 339" fill={cloth}/>
      <g className="wave">
        <path d="M40 305L27 266Q-5 235 9 220Q19 210 30 235L24 206Q22 190 34 191Q46 190 48 222L56 201Q63 190 72 197Q79 203 66 235Q83 222 87 234Q90 243 73 258Q67 264 63 274L78 312Z" fill={skin} strokeWidth="5"/>
        <path d="M68 238Q46 238 48 258" fill="none" strokeWidth="4"/>
        <path d="M24 290L69 274 76 297 32 315Z" fill="#fff9d8" strokeWidth="5"/>
        <path d="M29 309L75 291 87 332Q68 360 35 340Z" fill={cloth} strokeWidth="5"/>
        <circle cx="52" cy="320" r="4" fill="white" strokeWidth="3"/>
      </g>
    </g>}
    <g className={stage?'head':''}>
      <g fill={skin}>
       <path d="M129 115 Q86 109 79 56L91 56 Q101 91 141 88Z"/><circle cx="81" cy="48" r="16"/><circle cx="76" cy="43" r="5" fill={hi} stroke="none"/>
       <path d="M265 107Q311 100 314 49L301 49Q292 83 255 83Z"/><circle cx="311" cy="42" r="15"/><circle cx="306" cy="38" r="5" fill={hi} stroke="none"/>
       {shape!==1&&<path d="M101 165Q38 133 65 193Q73 215 107 210M300 167Q363 132 336 192Q329 210 307 211"/>}
       <path d={face}/>
      </g>
      <g clipPath={`url(#${u}clip)`} stroke="none">
       <path d="M97 101C59 309 344 255 305 130L365 180 323 270 163 299 63 257 63 123Z" fill={shade}/>
       <ellipse cx="202" cy="75" rx="95" ry="36" fill={shade} opacity=".53"/>
       {[[101,151,6],[110,132,5],[101,137,3],[287,131,7],[298,147,4],[283,145,3]].map(([x,y,r])=><circle key={x+'_'+y} cx={x} cy={y} r={r} fill={shade}/>)}
       <path d="M111 115Q139 80 168 84" stroke={hi} strokeWidth="9" fill="none" opacity=".85"/>
       <ellipse cx="128" cy="206" rx="17" ry="9" fill="#ff8589" opacity=".86"/><ellipse cx="273" cy="206" rx="17" ry="9" fill="#ff8589" opacity=".86"/>
      </g>
      <g transform={`translate(${look*5} 0)`}>
       <Eyes mode={shape} look={look}/>
       {shape!==1?<g strokeWidth="5">
        <path d="M154 209Q195 223 246 207Q238 247 197 246Q164 245 154 209Z" fill={ink}/>
        <path d="M175 238 Q189 223 219 238Q199 249 175 238" fill="#ff6c86" stroke="none"/>
        <path d="M179 216L180 225Q190 229 198 225L198 218M201 218L202 225Q211 228 219 223L218 216" fill="#fffce7" strokeWidth="1"/>
        <path d="M147 213Q148 206 156 205M244 203Q252 207 251 211" fill="none" strokeWidth="4"/>
       </g>:<><path d="M166 222Q193 252 239 217" fill="none" strokeWidth="7"/><path d="M224 227L234 238 237 218Z" fill="white" strokeWidth="3"/><path d="M237 215l7 6" strokeWidth="5"/></>}
      </g>
      <Hat index={hat} look={look}/>
    </g>
    {name&&<g transform={`translate(${stage?(look===1?138:260):200} 332) rotate(${look*-6})`}>
      <rect x="-60" y="-23" width="120" height="43" rx="9" fill="#fff6db" strokeWidth="4"/>
      <path d="M-47 -14H47" stroke="#ff6e5f" strokeWidth="6"/>
      <text y="10" textAnchor="middle" fill={ink} stroke="none" fontFamily="Fredoka" fontWeight="700" fontSize="23" lengthAdjust="spacingAndGlyphs" textLength={name.length>7?107:undefined}>{name}</text>
    </g>}
    {stage&&<>
      <ellipse cx="200" cy="584" rx="183" ry="19" fill="#190c36" opacity=".56" stroke="none"/>
      <path d="M93 545L65 565Q54 576 71 588H330Q344 580 335 564L305 539Z" fill="#453365"/>
      <rect x="61" y="561" width="278" height="19" rx="9" fill={dark}/>
      <path d="M43 395H357L310 546Q307 558 287 558H112Q94 558 90 546Z" fill={`url(#${u}panel)`}/>
      <path d="M80 412H320L299 525Q298 539 280 539H124Q103 539 101 525Z" fill={`url(#${u}neon)`}/>
      <rect x="111" y="438" rx="19" width="178" height="85" fill="#1e1538"/>
      <rect x="118" y="445" rx="15" width="164" height="71" fill="#352352" stroke="none"/>
      {[0,1].map(n=><g key={n} transform={`translate(${160+79*n} 481)`} stroke="none">
       <rect x="-35" y="-34" width="71" height="68" rx="9" fill="#241938"/>
       <text y="26" textAnchor="middle" fill={neon} fontFamily="Titan" fontSize="71">{String(score).padStart(2,'0')[n]}</text>
      </g>)}
      <rect x="22" y="368" width="356" height="52" rx="18" fill={dark}/>
      <path d="M37 361H361Q380 362 379 379Q379 396 360 398H39Q20 396 20 380Q19 364 37 361Z" fill={neon}/>
      <path d="M37 372H363" stroke="white" opacity=".66" strokeWidth="7"/>
      {Array.from({length:10},(_,i)=><circle key={i} cx={50+33*i} cy="407" r="5" fill="#fff5c3" stroke="none"/>)}
      <g transform={`translate(${look===1?267:133} 0)`} strokeWidth="5">
       <path d="M-44 354C-44 304 43 304 43 354Z" fill="#e73553"/><path d="M-37 343Q-26 310 25 331Q38 367 -37 343" fill="#ff6957" stroke="none"/>
       <path d="M-21 333Q-12 326 0 328" fill="none" stroke="#fff7ca" strokeWidth="6"/>
       <rect x="-54" y="349" width="108" height="16" rx="7" fill="#6d547a"/>
      </g>
      <path transform={look===1?'':'translate(400 0) scale(-1 1)'} d="M313 323Q350 303 361 344Q366 371 351 372Q340 372 340 350Q342 376 328 373Q316 371 319 351Q317 369 305 364Q292 357 301 340Z" fill={skin} strokeWidth="5"/>
    </>}
   </g>
 </svg>
}
