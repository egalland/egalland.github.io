// Montée et descente de l'optique. Le jeu lit la même planche dans les deux sens.
import sharp from 'sharp'
import path from 'node:path'
const folder=process.argv[2]
if(!folder)throw Error('Indiquer le répertoire des 21 images de chaque projecteur.')
const frames=21, size=280
for(const color of ['cyan','pink']){
  const items=[]
  for(let i=0;i<frames;i++){
    const src=path.join(folder,color+'-'+String(i).padStart(3,'0')+'.png')
    const input=await sharp(src).resize(size,size).png().toBuffer()
    items.push({input,top:0,left:i*size})
  }
  const create={width:frames*size,height:size,channels:4,background:{r:0,g:0,b:0,alpha:0}}
  const out=await sharp({create}).composite(items).webp({quality:84,alphaQuality:88,effort:5})
    .toFile('public/studio/'+color+'-tilt.webp')
  console.log(color,Math.round(out.size/1024)+' Kio')
}
