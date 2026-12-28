import { useState, useRef, useEffect, type ReactNode } from 'react'
import { Check, X, Trophy, Clock, Target, Flag, Zap, Swords, Search, Shuffle, ChevronDown, Crown, UsersRound, ListChecks, Award, Copy, Link2, Timer, LayoutGrid, Gem } from 'lucide-react'
import { Alien, DisplayName } from './Characters'
import { gameLink } from '../game/addresses.ts'
import {resultPose,time} from '../game/show.ts'
import type {Show} from './useShow'
import {Verdict} from './Show'
import { groups, theme, themes, randomLabel, rarities, valueOf } from '../game/themes.ts'
import type { Participant, Totals, View, Action, Rating } from '../game/themes.ts'

export type Send=(action:Action,value?:string)=>Promise<boolean>
export {time}
export const mean=(ms:number,n:number)=>n?(ms/n/1000).toFixed(1).replace('.',',')+' s':'—'
export const pct=(n:number,total:number)=>total?Math.round(n/total*100)+' %':'—'
const ordinal=(n:number)=>n===1?'1er':n+'e'
const status=(p:Participant)=>p.rank?ordinal(p.rank)+' à finir':({gaveup:'Abandon',left:'Hors ligne',passed:'Manche passée',waiting:'En attente',playing:'En jeu',done:'Terminé'})[p.status]
export function Modal({title,children,close,wide=false}:{title:string,children:ReactNode,close:()=>void,wide?:boolean}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const dialog=ref.current!
    dialog.showModal()
    return ()=>dialog.close()
  },[])
  return <dialog ref={ref} className={'panel dialog'+(wide?' wide':'')} aria-label={title} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===ref.current)close()}}>
    <div><div className="dialogHead"><h2>{title}</h2><button className="circle" aria-label="Fermer" onClick={close}><X/></button></div>{children}</div>
  </dialog>
}
export function Rules(){
 return <div className="rules">
  <article><UsersRound/><div><b>Monte sur le plateau</b><p>Entre ton pseudo et choisis ton alien parmi les 12 candidats. En solo, choisis un thème pour démarrer tout de suite. À plusieurs, rejoins un salon libre sans code ou crée ton propre salon. Les salons privés sont accessibles par code ou par lien.</p><p>Le plateau accueille jusqu’à 8 joueurs. Si tu arrives en pleine manche, tu joues dès la suivante.</p></div></article>
  <article><Target/><div><b>Un thème, dix réponses</b><p>L’hôte choisit le thème ou laisse faire le hasard. Valide chaque réponse avec Entrée ou la coche. Les autres aliens se tournent vers toi. Ils rient si tu te trompes et sursautent pour un mot très rare. Tes mots restent secrets jusqu’au bilan, et chacun peut trouver les mêmes réponses.</p></div></article>
  <article><Check/><div><b>Regarde ton pupitre</b><p>Une coche verte ajoute le mot à ta liste. Une croix rouge indique un refus. Si tu as déjà donné ce mot ou si tu dois préciser ta réponse, tu gardes ta série et ton taux de réussite.</p></div></article>
  <article><ListChecks/><div><b>Les petites fautes passent</b><p>Les listes du jeu vérifient les réponses. Accents et tirets sont facultatifs. Pour les personnalités, donne le nom complet en cas de doute. Les listes ne sont pas exhaustives.</p></div></article>
  <article><Gem/><div><b>Les réponses rares rapportent plus</b>
    <div className="scale">{rarities.map((text,i)=><span data-tier={i} key={text}>{text} <b>{10+i} pts</b></span>)}</div>
    <p>Chaque réponse compte une fois par joueur et par manche. Le jeu mesure la part des joueurs qui l’ont trouvée sur ce thème, tous salons confondus. Les variantes partagent le même compteur.</p>
    <p>Au premier essai validé pour un mot, sa rareté est estimée. Les parties suivantes affinent cette estimation. Un même mot vaut autant de points pour tout le monde pendant la manche.</p>
  </div></article>
  <article><Trophy/><div><b>La vitesse rapporte</b><p>Le premier à trouver dix réponses gagne 50 points de bonus et remporte la manche. Le deuxième gagne 15 points de bonus, puis le bonus baisse de 2 points par place. Les scores se cumulent dans le salon.</p></div></article>
  <article><Flag/><div><b>Changer de thème</b><p>En solo, tu peux passer immédiatement en gardant tes points. À plusieurs, tu peux abandonner ou voter pour passer, même après avoir fini. La majorité stricte arrête la manche. À deux, il faut vos deux votes.</p></div></article>
  <article><Timer/><div><b>Le chrono</b><p>Pas de limite de temps. Le chrono s’arrête à ta dixième bonne réponse, à l’abandon ou à la fin de la manche. Pour ta moyenne, on divise ce temps par le nombre de bonnes réponses.</p></div></article>
 </div>
}
export function Statistics({totals,room}:{totals:Totals,room:View|null}){
 const [local,setLocal]=useState(false)
 const t=(room&&!local?room.players.find(p=>p.id===room.me)?.total:null)??totals
 return <>
  {room&&<div className="tabs"><button className={!local?'chosen':''} onClick={()=>setLocal(false)}>{room.mode==='solo'?'Ma partie':'Ce salon'}</button><button className={local?'chosen':''} onClick={()=>setLocal(true)}>Cet appareil</button></div>}
  <div className="statGrid">{([
   [Swords,t.rounds,'Manches jouées'],[Trophy,t.wins,'Premières places'],[Award,t.score,'Points gagnés'],
   [Check,t.valid,'Bonnes réponses'],[Clock,mean(t.ms,t.valid),'Par bonne réponse'],[Target,pct(t.valid,t.attempts),'Réussite'],
   [Zap,t.best?time(t.best,true):'—','Meilleur 10/10'],[ListChecks,t.finished,'Manches à 10/10']
  ] as const).map(([Icon,value,title])=><div key={title}><Icon/><strong>{value}</strong><span>{title}</span></div>)}</div>
  <p className="extraPoints"><Gem size={18}/>Bonus de rareté · {t.rarityPoints??0} pt{t.rarityPoints===1?'':'s'} inclus dans le score</p>
  <p className="subtle">{room&&!local?'Les statistiques se mettent à jour à chaque bilan.':'Les bilans vus sur ce navigateur sont enregistrés automatiquement, parties solo comprises.'} Les doublons et les réponses ambiguës ne comptent pas comme des erreurs.</p>
 </>
}
const norm=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
export function Topics({selected,choose,busy=false}:{selected:string,choose:(key:string)=>void,busy?:boolean}){
 const [filter,setFilter]=useState('')
 const show=themes.filter(t=>norm(t.label+' '+groups[t.group]).includes(norm(filter)))
 return <>
   <label className="search"><Search size={20}/><input aria-label="Rechercher un thème" placeholder="Rechercher un thème…" value={filter} onChange={e=>setFilter(e.target.value)}/></label>
   <div className="choices">
    <button disabled={busy} className={'tile random '+(selected==='random'?'chosen':'')} onClick={()=>choose('random')}><Shuffle/>{randomLabel}{selected==='random'&&<Check/>}</button>
    {groups.map((name,i)=>{const items=show.filter(t=>t.group===i);return items.length?<section key={i}><h3>{name}</h3><div className="catgrid">{items.map(t=><button key={t.id} disabled={busy} className={'tile '+(selected===t.id?'chosen':'')} onClick={()=>choose(t.id)}>{t.label}{selected===t.id&&<Check size={18}/>}</button>)}</div></section>:null})}
    {!show.length&&<p>Aucun thème trouvé. Essaie un autre mot.</p>}
   </div>
 </>
}
export function Setup({room,pick,send,busy}:{room:View,pick:()=>void,send:Send,busy:boolean}){
 const choice=theme(room.selection)
 const isHost=room.host===room.me
 const solo=room.mode==='solo'
 const first=room.phase==='lobby'
 const label=choice?.label??randomLabel
 return <div className="setup">
   <div className="eyebrow">{first?'Thème de la manche':'Manche suivante'}</div>
   {isHost?<button disabled={busy} className="picker" onClick={pick}>{choice?<ListChecks/>:<Shuffle/>}<span>{label}</span><ChevronDown/></button>:<h3>{label}</h3>}
   {first&&<p>{choice?.hint??'Un tirage parmi '+themes.length+' thèmes, sans répétition.'}</p>}
   {isHost?<button className="btn green" disabled={busy} onClick={()=>send('start')}><Swords/>{solo?'Rejouer en solo':first?'Lancer la partie':'Lancer la manche'}</button>:<div className="waiting">En attente de {room.players.find(p=>p.id===room.host)?.name}…</div>}
 </div>
}
export function Lobby({room,pick,send,busy,pickCharacter}:{room:View,pick:()=>void,send:Send,busy:boolean,pickCharacter:()=>void}){
 const [copied,setCopy]=useState('')
 const [fallback,setFallback]=useState('')
 async function copy(what:string){
   const value=what==='code'?room.code:gameLink(location.href,room.code)
   try{await navigator.clipboard.writeText(value);setCopy(what);setTimeout(()=>setCopy(''),1900)}
   catch{setFallback(value)}
 }
 const players=room.players.filter(p=>p.connected)
 return <section className="lobby panel">
   <h1>{room.mode==='open'?'Salon libre':'Salon privé'}</h1>
   <div className="invite">
    <button className="code" onClick={()=>copy('code')} title="Copier le code"><span>Code du salon</span><strong>{room.code}</strong>{copied==='code'?<Check/>:<Copy size={20}/>}</button>
    <button className="btn violet compact" onClick={()=>copy('link')}>{copied==='link'?<Check/>:<Link2/>}{copied==='link'?'Lien copié !':'Copier le lien'}</button>
   </div>
   {fallback&&<input className="fallback" aria-label="Invitation à copier" readOnly value={fallback} onFocus={e=>e.target.select()}/>}
   <div className="tableWrap"><div className="eyebrow">Sur le plateau · {players.length}/8</div>
   <div className="players">{players.map(p=>
     <div className="contestant" key={p.id}>
       <Alien portrait index={p.avatar}/>
       <span className="nameTag">
        {room.host===p.id&&<Crown size={17} aria-label="Hôte"/>}
        <DisplayName name={p.name}/>
        {p.id===room.me&&<span className="you">Toi</span>}
       </span>
     </div>)}
   {players.length<2&&<div className="contestant extra"><span><UsersRound size={32}/>{room.mode==='open'?'Place libre':'En attente d’amis'}</span></div>}</div></div>
   <button className="lobbyChange" onClick={pickCharacter} disabled={busy} aria-haspopup="dialog"><LayoutGrid size={18}/>Changer d’alien</button>
   <Setup room={room} pick={pick} send={send} busy={busy}/>
 </section>
}
function AnswerList({room,answers}:{room:View,answers:Rating[]}){
 return <ul className="breakdown">{answers.map(a=>{
   const uses=room.players.filter(p=>p.answers.includes(a.answer)).length
   return <li key={a.answer} data-tier={a.tier}>
     <div><b>{a.answer}</b><small>{uses} fois ici · {a.total??(a.previous+uses)} fois au total</small></div>
     <div className="level">{rarities[a.tier]}{a.previous===0&&<small>Estimée</small>}</div>
     <strong>+{valueOf(a)}</strong>
   </li>
 })}</ul>
}
function Detail({room,player:p,me,overall}:{room:View,player:Participant,me:boolean,overall:boolean}){
 const awards=p.answers.map(word=>room.ratings.find(a=>a.answer===word)).filter((a):a is Rating=>!!a)
 const rarity=awards.reduce((n,a)=>n+a.tier,0)
 return <details className={'resultRow'+(me?' self':'')}>
  <summary>
   <Alien index={p.avatar} pose={overall?undefined:resultPose(p,room.players.some(q=>q.rank===1))}/>
   <div className="who"><b><DisplayName name={p.name}/>{me&&<span className="you">Toi</span>}</b><small>{overall?p.total.wins+' victoire'+(p.total.wins===1?'':'s'):status(p)}</small></div>
   <div className="fig"><b>{overall?p.total.valid:p.count+'/10'}</b><small>Réponses</small></div>
   <div className="fig"><b>{time(overall?p.total.ms:p.elapsed,true)}</b><small>Temps</small></div>
   <div className="fig avg"><b>{overall?mean(p.total.ms,p.total.valid):mean(p.elapsed,p.count)}</b><small>Par réponse</small></div>
   <div className="fig pts"><b>{overall?p.total.score:p.points}</b><small>Points</small></div>
   <ChevronDown size={18}/>
  </summary>
  <div className="detailBody">
   {overall?<p>{p.total.rounds} manches · {pct(p.total.valid,p.total.attempts)} de réussite · Meilleur 10/10 {p.total.best?time(p.total.best,true):'—'}</p>:<>
   <p>{p.attempts} essai{p.attempts===1?'':'s'} · {pct(p.count,p.attempts)} de réussite{rarity?' · Rareté +'+rarity+' pts':''}{p.rank?' · Vitesse +'+p.speed+' pts':''}</p>
   {awards.length?<AnswerList room={room} answers={awards}/>:<div className="tags">{p.answers.map(a=><span key={a}>{a}</span>)}</div>}</>}
  </div>
 </details>
}
export function Results({room,pick,send,busy,show}:{room:View,pick:()=>void,send:Send,busy:boolean,show:Show}){
 const [tab,setTab]=useState<'round'|'rarity'|'overall'>('round')
 const overall=tab==='overall'
 const awards=[...room.ratings].sort((a,b)=>b.tier-a.tier||(a.total??0)-(b.total??0)||a.answer.localeCompare(b.answer,'fr'))
 const sorted=room.players.filter(p=>overall||p.status!=='waiting').sort((a,b)=>overall?b.total.score-a.total.score:b.points-a.points)
 return <section className="panel results">
  <Verdict room={room} show={show}/>
  <div className="tabs"><button className={tab==='round'?'chosen':''} onClick={()=>setTab('round')}>Cette manche</button>
    {awards.length>0&&<button className={tab==='rarity'?'chosen':''} onClick={()=>setTab('rarity')}>Raretés</button>}
    <button className={overall?'chosen':''} onClick={()=>setTab('overall')}>{room.mode==='solo'?'Mon total':'Classement général'}</button></div>
  {tab==='rarity'&&awards.length>0?<section className="roundWords">
    <div className="eyebrow"><Gem size={17}/>{awards.length} réponse{awards.length>1?'s':''} distincte{awards.length>1?'s':''}</div>
    <p className="note">Le total inclut tous les salons sur ce thème. « Estimée » signifie que personne n’avait encore donné cette réponse.</p>
    <AnswerList room={room} answers={awards}/>
  </section>:<>
    <div className="details">{sorted.map(p=><Detail key={p.id+String(overall)} room={room} player={p} me={p.id===room.me} overall={overall}/>)}</div>
    <p className="note">{overall?'Points cumulés depuis le début de la partie.':'Déplie une ligne pour voir les réponses et leurs points. Le temps moyen est calculé par bonne réponse.'}</p>
  </>}
  {tab==='round'&&room.samples.length>0&&<div className="examples"><b>{room.mode==='solo'?'Tu pouvais aussi dire…':'Vous pouviez aussi dire…'}</b><div className="tags">{room.samples.map(s=><span key={s}>{s}</span>)}</div></div>}
  <Setup room={room} pick={pick} send={send} busy={busy}/>
 </section>
}
