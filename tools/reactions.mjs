// Blender rend les réactions en images séparées. Une bande WebP par pose permet
// de déclencher deux fois la même animation, même dans deux vues du même salon.
import {mkdir, readdir} from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const large=process.argv.includes('--large')
const [input,...requested]=process.argv.slice(2).filter(arg=>arg!=='--large')
if(!input)throw Error('Indiquer le répertoire des séquences PNG de Blender.')
const base='public/cast'
const names=requested.length?requested:(await readdir(base+'/mini')).filter(f=>f.endsWith('.webp')).map(f=>path.parse(f).name)
const clips={yes:12,wrong:12,think:12,wow:16,win:16,sad:16}
sharp.concurrency(3)
sharp.cache(false)

async function encode(name,clip,frames){
 const size=large?400:clip==='win'?256:208
 const columns=large?4:frames
 const files=[]
 let min=256
 for(let f=1;f<=frames;f++){
   const file=path.join(input,name,clip,String(f).padStart(3,'0')+'.png')
   const source=sharp(file)
   const {width,height,hasAlpha}=await source.metadata()
   if(!hasAlpha||width!==height||width<size)throw Error('Cadrage incorrect '+file)
   const rgba=await source.raw().toBuffer()
   // Écarter toute coupe sur les côtés ou en haut, y compris au sommet des sauts.
   for(let y=0;y<width;y++)for(let x=0;x<width;x++){
     if(rgba[(y*width+x)*4+3]>100) min=Math.min(min,x,width-1-x,y)
   }
   files.push(await sharp(file).resize(size).png().toBuffer())
 }
 const folder=path.join(base,large?'close':'reactions',name)
 await mkdir(folder,{recursive:true})
 const out=path.join(folder,clip+'.webp')
 const sheet=sharp({create:{width:size*columns,height:size*(frames/columns),channels:4,background:{r:0,g:0,b:0,alpha:0}}})
 const info=await sheet.composite(files.map((file,i)=>({input:file,left:(i%columns)*size,top:Math.floor(i/columns)*size})))
   .webp({quality:large?84:clip==='win'?82:76,alphaQuality:large?88:76,effort:4}).toFile(out)
 console.log(name,clip,Math.ceil(info.size/1024)+' Kio',min+' px')
 if(!min)throw Error('Bord à vérifier dans '+out)
}
for(const name of names){
 if(!/^[a-z]+$/.test(name))throw Error('Nom incorrect')
 for(const [clip,frames] of Object.entries(clips))await encode(name,clip,frames)
}
