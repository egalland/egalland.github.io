// Vingt poses 3D par direction. Les cinq premières servent aussi au retour.
// Les petits pupitres ne chargent que les directions visibles à leur table.
import sharp from 'sharp'
import path from 'node:path'
import {mkdir,readdir} from 'node:fs/promises'
const [input,dirs='all',...actors]=process.argv.slice(2)
if(!input)throw Error('Indiquer le répertoire des séquences Blender.')
const axes=['e','se','s','sw','w','nw','n','ne']
const names=actors.length?actors:(await readdir('public/cast/mini')).filter(s=>s.endsWith('.webp')).map(s=>path.parse(s).name)
sharp.concurrency(3)
sharp.cache(false)
let bytes=0,files=0
for(const name of names){
  if(!/^[a-z]+$/.test(name))throw Error('Personnage incorrect')
  const target=path.join('public/cast/watch',name)
  await mkdir(target,{recursive:true})
  for(const dir of (dirs==='all'?axes:dirs.split(','))){
    if(!axes.includes(dir))throw Error('Direction inconnue')
    const frames=[]
    let margin=Infinity,cut=0
    for(let n=1;n<=20;n++){
      const src=path.join(input,name,dir,String(n).padStart(3,'0')+'.png')
      const {data,info}=await sharp(src).raw().toBuffer({resolveWithObject:true})
      const {width:w,height:h,channels}=info
      if(w!==h||w<(dir==='e'?384:224)||channels!==4)throw Error('Format incorrect '+src)
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if(data[(y*w+x)*4+3]<110)continue
        const safe=Math.min(x,w-1-x,y)
        if(safe<margin){margin=safe;cut=n}
      }
      frames.push({data,raw:{width:w,height:h,channels}})
    }
    if(!margin)throw Error('Cadrage à revoir '+name+' '+dir+' '+cut)
    // Les deux grands portraits du duel regardent tous deux vers le centre.
    for(const side of (dir==='e'?[224,384]:[224])){
      const tiles=[]
      for(const [index,{data,raw}] of frames.entries()){
        const pixels=await sharp(data,{raw}).resize(side).raw().toBuffer()
        tiles.push({input:pixels,raw:{width:side,height:side,channels:4},
          left:(index%5)*side,top:Math.floor(index/5)*side})
      }
      const url=path.join(target,(side===384?'close':dir)+'.webp')
      const sheet=sharp({create:{width:side*5,height:side*4,channels:4,background:'#00000000'}})
      const info=await sheet.composite(tiles).webp({quality:side===384?83:76,alphaQuality:82,effort:4}).toFile(url)
      bytes+=info.size
      files++
      console.log(url,Math.round(info.size/1024)+' Kio',margin+' px')
    }
  }
}
console.log(files+' planches, '+(bytes/1048576).toFixed(2)+' Mio')
