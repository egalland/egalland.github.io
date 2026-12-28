// Deux définitions pour l'enseigne animée et, en option, une copie de diffusion.
import sharp from 'sharp'
import path from 'node:path'
import {mkdir} from 'node:fs/promises'
const [folder,master]=process.argv.slice(2)
if(!folder)throw Error('Indiquer le répertoire des 56 images de la pulsation.')
sharp.cache(false)
sharp.concurrency(3)
async function encode(file,width,count,quality){
  const height=Math.round(width*.512), pixels=width*height*4
  const frames=Buffer.alloc(pixels*count)
  const delay=[]
  let margin=width
  for(let i=0;i<count;i++){
    const number=String(Math.floor(56*i/count)).padStart(3,'0')
    const pic=sharp(path.join(folder,'logo-'+number+'.png'))
    const info=await pic.metadata()
    if(!info.hasAlpha||info.width<width)throw Error('Image non conforme '+number)
    const data=await pic.resize(width,height,{fit:'fill'}).raw().toBuffer()
    data.copy(frames,pixels*i)
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      if(data[(y*width+x)*4+3]>100)margin=Math.min(margin,x,y,width-1-x,height-1-y)
    }
    const elapsed=j=>Math.round(2800*j/count)
    delay.push(elapsed(i+1)-elapsed(i))
  }
  if(margin<2)throw Error('L’enseigne touche le bord du cadre')
  await mkdir(path.dirname(file),{recursive:true})
  const raw={width,height:count*height,channels:4,pageHeight:height}
  const out=await sharp(frames,{raw}).webp({quality,alphaQuality:85,loop:0,effort:4,delay}).toFile(file)
  console.log(file,Math.round(out.size/1024)+' Kio',margin+' px de marge')
}
await encode('public/studio/pulse.webp',832,56,81)
await encode('public/studio/pulse-mini.webp',520,42,76)
if(master)await encode(master,1056,56,93)
