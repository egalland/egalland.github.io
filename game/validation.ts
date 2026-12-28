import catalogue from './data/catalogue.json' with { type: 'json' }
import lexique from './data/lexique.json' with { type: 'json' }
import additions from './data/ajouts.json' with { type: 'json' }
import spellings from './data/variantes.json' with { type: 'json' }

const data: Record<string,string>={...catalogue,...lexique, pays:[lexique.pays,lexique.europe,lexique.afrique].join('|')}
const extra: Record<string,string>=additions
const variants: Record<string,Record<string,string[]>>=spellings
const indexes=new Map<string,ReturnType<typeof index>>()
// Keep everyday words from matching somebody's last name by accident.
const nouns=new Set(Object.keys(lexique).flatMap(id=>[data[id],extra[id]??''].join('|').split(/[|=]/).map(normalize)))
export function normalize(value:string){
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/œ/g,'oe').replace(/æ/g,'ae').replace(/ß/g,'ss').replace(/ø/g,'o').replace(/ł/g,'l').replace(/[đð]/g,'d').replace(/[^a-z0-9]/g,'')
}
function withoutArticle(s:string){
  return s.trim().replace(/^(?:(?:les?|la|des|du|un|une|de la)\s+|(?:l|de l)['’])/i,'')
}
function index(id:string){
  const names=new Map<string,string|null>()
  const people=id in catalogue&&id!=='villes'
  const candidates:string[][]=[]
  const list:string[]=[]
  const aliases=new Map<string,string|null>()
  const firstNames=new Map<string,number>()
  const explicit=new Set<string>()
  function alias(a:string,canonical:string){
    const k=normalize(a)
    if(k.length>=3)aliases.set(k,aliases.has(k)&&aliases.get(k)!==canonical?null:canonical)
  }
  const more=id==='pays'?{...variants.europe,...variants.afrique,...variants.pays}:variants[id]
  const core=data[id].split('|')
  const entries=extra[id]?core.concat(extra[id].split('|')):core
  for(const entry of entries){
    const parts=entry.split('=')
    const name=parts[0]
    if(more&&Object.hasOwn(more,name))parts.push(...more[name])
    list.push(name)
    for(const text of parts){
      const k=normalize(text)
      if(!k)continue
      if(!names.has(k))names.set(k,name)
      if(people&&(text!==name||/[.]/.test(name)))explicit.add(k)
      if(!people&&withoutArticle(text)!==text)alias(withoutArticle(text),name)
      if(/^(villes|departements|fromages|capitales|pays)$/.test(id)&&/\bSaint/.test(text))alias(text.replace(/\bSaint/g,'St'),name)
    }
    if(people){
      const words=name.split(' ')
      if(words.length>1){
        const given=normalize(words[0])
        firstNames.set(given,1+(firstNames.get(given)??0))
        const surname=words.at(-1)!
        if(!/^(?:Jr\.?|[IVX]+|[a-z]\.?)$/i.test(surname)&&!nouns.has(normalize(surname)))alias(surname,name)
        alias(words.slice(1).join(' ')+words[0],name)
        if(words.length>2 && /^(de|du|des|le|la|van|von|el)$/i.test(words.at(-2)!))alias(words.slice(-2).join(' '),name)
      }
    }
  }
  for(const [k,v] of aliases)if(!names.has(k))names.set(k,(firstNames.get(k)??0)>3?null:v)
  if(people){
    const stageNames=new Set(['barbara','renaud','camille','dalida','mika','colette','santa','jenifer','alizee','jul','pele','ronaldo','neymar','shakira','zendaya','louane','adele','angele','marta','izia','amir','marieantoinette','dorothee','leslie','marcelo','christophe','gregoire','sheila','monique'])
    for(const [k,n] of firstNames)if(n>5&&names.has(k)&&!explicit.has(k)&&!stageNames.has(k))names.set(k,null)
  }
  for(const [k,v] of names)if(v&&k.length>=4)(candidates[k.length]??=[]).push(k)
  return {names,list,candidates,people,firstNames,originalSize:core.length}
}
function get(id:string){
  const saved=indexes.get(id)
  if(saved)indexes.delete(id)
  else if(indexes.size>=3)indexes.delete(indexes.keys().next().value!)
  const result=saved??index(id)
  indexes.set(id,result)
  return result
}
export function position(id:string,name:string){
  const {list,originalSize}=get(id)
  const rank=list.indexOf(name)
  return {rank,original:rank>=0&&rank<originalSize}
}
// Try singular forms of individual words only when the full phrase is listed.
function singulars(value:string){
  const words=value.split(/[\s-]+/).map(normalize)
  if(words.length>7)return []
  let forms=['']
  for(const w of words){
    const alt=w==='yeux'?'oeil':w.endsWith('aux')&&w.length>=5&&!w.endsWith('eaux')?w.slice(0,-3)+'al':
      w.length>=4&&/[sx]$/.test(w)?w.slice(0,-1):''
    forms=forms.flatMap(prefix=>alt?[prefix+w,prefix+alt]:[prefix+w])
  }
  return forms.slice(1)
}
// Optimal string alignment, bounded by the maximum number of edits.
// Swapping adjacent letters counts as one error.
export function distance(a:string,b:string,max:number){
  const n=a.length,m=b.length
  if(Math.abs(m-n)>max)return max+1
  let prev2:number[]=[],prev:number[]=[],row:number[]=[]
  for(let j=0;j<=m;j++)prev[j]=j
  for(let i=1;i<=n;i++){
    let best=i
    row[0]=i
    for(let j=1;j<=m;j++){
      let d=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+Number(a[i-1]!==b[j-1]))
      if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d=Math.min(d,prev2[j-2]+1)
      row[j]=d
      if(d<best)best=d
    }
    if(best>max)return max+1
    const t=prev2
    prev2=prev
    prev=row
    row=t
  }
  return prev[m]
}
export function lookup(id:string,value:string):string|null|undefined{
  const {names,candidates,people,firstNames}=get(id)
  let q=normalize(value)
  if(names.has(q))return names.get(q)
  if(!people){
    q=normalize(withoutArticle(value))
    if(names.has(q))return names.get(q)
    if(!['villes','pays','afrique','europe','capitales','departements','regions','elements'].includes(id)){
      for(const form of singulars(withoutArticle(value)))if(names.has(form))return names.get(form)
    }
    if(q.length>2&&q.endsWith('s')&&names.has(q.slice(0,-1)))return names.get(q.slice(0,-1))
    if(names.has(q+'s'))return names.get(q+'s')
  }
  if(q.length<4||q.length>48||/\d/.test(q))return
  if(people&&((firstNames.get(q)??0)>1||q.length<7))return
  const limit=q.length>=16?3:q.length>=(people?9:11)?2:1
  let best=limit+1,matched:string|null|undefined
  for(let l=q.length-limit;l<=q.length+limit;l++){
    for(const k of candidates[l]??[]){
      if(Math.abs(l-q.length)>best||q.length===4&&l<5)continue
      if(people&&l<7)continue
      if(q.length>=5&&k[0]!==q[0]&&k[1]!==q[0]&&k[0]!==q[1]&&k[l-1]!==q.at(-1)&&limit===1)continue
      const d=distance(k,q,Math.min(best,limit))
      if(d>limit||d>best)continue
      if(d<best){best=d;matched=names.get(k)}
      else if(matched!==names.get(k))matched=null
    }
  }
  return matched
}
export function examples(id:string,used:string[]){
  const {list,people}=get(id)
  const pool=(people||id==='villes'?list.slice(0,160):list).filter(s=>!used.includes(s))
  const result:string[]=[]
  while(pool.length&&result.length<5)result.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
  return result
}
