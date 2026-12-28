import {memo} from 'react'
import { Star } from './Art'
const dots=Array.from({length:110},(_,i)=>({x:(i*173+57)%1420,y:((i*i*253+25*i)%590)+35,r:i%4*.6+1}))
function Lamp({x,flip=false,scale=1}:{x:number,flip?:boolean,scale?:number}){
 return <g transform={`translate(${x} -8) scale(${flip?-scale:scale} ${scale})`}>
   <g className={scale<1?'studioLamp sideLamp':'studioLamp'} transform="rotate(-28)">
    <path className="cone" d="M-25 64L-168 930H178L25 64Z" fill="url(#beam)"/>
    <path d="M-4 -80V28" stroke="#120e2c" strokeWidth="13"/>
    <path d="M-41 47V2H41V47" stroke="#372660" strokeWidth="7" fill="none"/>
    <g stroke="#130d2d" strokeWidth="6">
      <path d="M-26 60V16L-19 10H17L25 16V60Z" fill="#624378"/>
      <path d="M-26 27H1V54H-26" fill="#2b1849" stroke="none"/>
      <path d="M-32 40H32L42 73H-42Z" fill="#392754"/>
      <ellipse cx="0" cy="72" rx="40" ry="12" fill="#ffb05c"/>
    </g>
    <ellipse cx="0" cy="75" rx="33" ry="8" fill="#fff9cd"/>
    <circle cy="83" r="95" fill="url(#glow)"/>
   </g>
 </g>
}
export const Stage=memo(function Stage({show=false}:{show?:boolean}){
 return <div className={'stage-bg'+(!show?' dim':'')} aria-hidden="true">
  <svg preserveAspectRatio="none" viewBox="0 0 1440 900" width="100%" height="100%">
   <defs>
    <radialGradient id="space" cx=".5" cy=".7" r=".75"><stop stopColor="#ab53db"/><stop offset=".5" stopColor="#5d2b9f"/><stop offset="1" stopColor="#1c103c"/></radialGradient>
    <linearGradient id="beam" x2="0" y2="100%"><stop stopColor="#ffffba" stopOpacity=".62"/><stop offset=".42" stopColor="#ffe7cc" stopOpacity=".19"/><stop offset="1" stopColor="#ffc5fa" stopOpacity="0"/></linearGradient>
    <linearGradient id="floor" x2="0" y2="100%"><stop stopColor="#e07af3"/><stop offset=".16" stopColor="#a354e7"/><stop offset=".6" stopColor="#6337b9"/><stop offset="1" stopColor="#382377"/></linearGradient>
    <linearGradient id="rim" x2="0" y2="100%"><stop stopColor="#744bcc"/><stop offset=".55" stopColor="#ac60e1"/><stop offset="1" stopColor="#5b31a6"/></linearGradient>
    <linearGradient id="drape" x2="1" y2=".1"><stop stopColor="#230f43"/><stop offset=".45" stopColor="#6b2481"/><stop offset="1" stopColor="#301353"/></linearGradient>
    <radialGradient id="glow"><stop stopColor="#ffde8a" stopOpacity=".52"/><stop offset="1" stopColor="#ffdf91" stopOpacity="0"/></radialGradient>
    <radialGradient id="lit"><stop stopColor="#edd7ff" stopOpacity=".63"/><stop offset="1" stopColor="#c684ff" stopOpacity="0"/></radialGradient>
    <pattern id="grid" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="2" fill="#fff" opacity=".23"/></pattern>
    <pattern id="bulbs" width="55" height="36" patternUnits="userSpaceOnUse"><circle cx="25" cy="18" r="18" fill="url(#glow)"/><circle cx="25" cy="18" r="7" fill="#ffef98"/></pattern>
   </defs>
   <path fill="url(#space)" d="M0 0H1440V900H0Z"/>
   <path fill="url(#grid)" opacity=".34" d="M0 110H1440V710H0Z"/>
   <ellipse cx="720" cy="640" rx="520" ry="505" fill="#42207e" opacity=".7"/>
   <g strokeLinejoin="round" fill="none">
     <ellipse cx="720" cy="634" rx="563" ry="532" stroke="#281647" strokeWidth="100"/>
     <ellipse cx="720" cy="634" rx="563" ry="532" stroke="url(#rim)" strokeWidth="86"/>
     <ellipse cx="720" cy="634" rx="564" ry="532" stroke="#402069" strokeWidth="56"/>
     <ellipse cx="720" cy="635" rx="519" ry="489" stroke="#ff9adf" strokeWidth="8"/>
     <ellipse cx="720" cy="633" rx="610" ry="573" stroke="#ab79f1" strokeWidth="5"/>
     <ellipse cx="720" cy="624" rx="480" ry="449" stroke="#aa62e1" opacity=".5" strokeWidth="4"/>
   </g>
   {Array.from({length:35},(_,i)=>{const a=Math.PI*(i-17)/34;return <g key={i} transform={`translate(${(720+Math.sin(a)*564).toFixed(2)} ${(634-Math.cos(a)*532).toFixed(2)})`}><g className="marqueeLamp" style={{animationDelay:-Math.abs(i-17)*.115+'s'}}><circle r="30" fill="url(#glow)"/><circle r="12" fill="#ffbb52"/><circle r="9" fill="#fff9bb"/></g></g>})}
   {dots.map(({x,y,r},i)=>i%8===0?<path className="skyStar" style={{animationDelay:-.117*i+'s'}} key={i} transform={`translate(${x} ${y})`} d="M0 -10Q0 0 -7 0Q0 0 0 10Q0 0 7 0Q0 0 0 -10" fill="#ffdfb6"/>:<circle key={i} cx={x} cy={y} r={r} opacity=".7" fill="#dbc2ff"/>)}
   {[[320,182,15],[1120,199,21],[426,323,10],[1268,340,12],[979,400,9],[174,346,10],[420,518,15],[1030,550,16],[748,480,13]].map(([x,y,r])=><Star key={x} x={x} y={y} r={r} fill="#ffde6e" angle={x%45-23}/>)}
   {[false,true].map(f=><g key={String(f)} transform={f?'translate(1440) scale(-1 1)':''}>
     <path d="M0 0H256Q227 158 90 359Q80 492 151 717H0Z" fill="url(#drape)" stroke="#20103e" strokeWidth="8"/>
     <path d="M0 411Q143 201 161 0H214Q162 224 53 372L90 733H19Q34 526 12 409L1 380Z" fill="#421558"/>
     <path d="M0 224Q79 110 75 0H129Q65 229 0 291ZM56 390Q97 539 108 689" fill="#381653" stroke="#381653" strokeWidth="5"/>
     <path d="M3 344L93 360L88 397L-10 381" stroke="#291037" strokeWidth="7" fill="#f69752"/>
     <path d="M0 355L85 370" stroke="#ffda66" strokeWidth="9"/>
     <path d="M0 621H505V754H0Z" fill="#4a226e"/>
     <path d="M0 634H505V684H0Z" fill="url(#bulbs)"/>
     <path d="M0 622H501" stroke="#f08ee5" strokeWidth="8"/>
    </g>)}
   <path d="M0 679H1440V900H0Z" fill="url(#floor)"/>
   <g fill="none" stroke="#e698ff" opacity=".34" strokeWidth="2">
    {Array.from({length:17},(_,i)=><path key={i} d={`M${720+(i-8)*100} 680L${720+(i-8)*253} 920`}/>)}
    {[697,724,770,839].map(y=><path key={y} d={`M0 ${y}H1440`}/>)}
   </g>
   <ellipse cx="720" cy="762" rx="712" ry="91" fill="#8951dc" stroke="#f6aaf4" strokeWidth="7"/>
   <ellipse cx="720" cy="760" rx="706" ry="82" fill="#6c3eb7" stroke="#52258e" strokeWidth="4"/>
   <ellipse cx="720" cy="747" rx="620" ry="69" fill="url(#lit)"/>
   <ellipse cx="289" cy="775" rx="245" ry="42" fill="url(#lit)"/><ellipse cx="1151" cy="775" rx="245" ry="42" fill="url(#lit)"/>
   <path d="M0 -10Q720 112 1440 -10" stroke="#1b103e" strokeWidth="65" fill="none"/>
   <path d="M0 3Q720 132 1440 3" stroke="#583683" strokeWidth="5" fill="none"/>
   <Lamp x={198}/><Lamp x={1242} flip/><Lamp x={382} flip scale={.82}/><Lamp x={1058} scale={.82}/>
   {Array.from({length:24},(_,i)=>{const x=(i*83+57)%1400;const y=117+(i*137)%545;return <g className="fleck" key={i} style={{animationDelay:-i*.61+'s'}}><rect x={x} y={y} width="6" height="17" rx="2" fill={['#f5c046','#ff80ba','#67efea','#c6ff70'][i%4]} transform={`rotate(${i*91+26} ${x} ${y})`}/></g>})}
   <g fill="#24103e">
    {[0,1440].map((x,i)=><g key={x} transform={`translate(${x} 903) scale(${i?-1:1} 1)`}>
     <path d="M0 -95Q110 -45 232 -31T552 15H0Z"/>
     {[0,90,201,293,384,461].map((x,j)=><g key={x} transform={`translate(${x} ${j*13-56}) scale(${1-j*.07})`}>
      <g className="spectator" style={{animationDelay:-(j*3+i)*.184+'s'}}>
      <path d="M-63 66Q-69 0 -32 -8A51 53 0 1 1 32 -8Q74 2 70 66Z"/>
      <path d="M0 -85Q-4 -114 -21 -120M7 -77Q10 -116 32 -126" stroke="#24103e" strokeWidth="7" fill="none"/>
      <circle cx="-24" cy="-121" r="9"/><circle cx="34" cy="-126" r="10"/>
      </g>
     </g>)}
    </g>)}
   </g>
  </svg>
  <div className="stageWash"/><div className="floorGlow"/>
 </div>
})
