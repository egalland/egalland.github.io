// Le quart inférieur droit du cadrage 3D suffit pour la manche et les doigts.
// Une seule texture par personnage, partagée entre les deux côtés du décor.
import sharp from 'sharp'
import {mkdir,readdir} from 'node:fs/promises'
import path from 'node:path'

const [input,...requested]=process.argv.slice(2)
if(!input)throw Error('Indiquer le répertoire des images de Blender.')
sharp.concurrency(3)
sharp.cache(false)
const target='public/buzzer'
await mkdir(target,{recursive:true})
const cell=256
for(const file of await readdir('public/cast/mini')){
  if(!file.endsWith('.webp'))continue
  const name=path.parse(file).name
  if(requested.length&&!requested.includes(name))continue
  const parts=[]
  for(let f=1;f<=16;f++){
    const png=sharp(path.join(input,name,'buzzer',String(f).padStart(3,'0')+'.png'))
    const {width:w,height:h,hasAlpha}=await png.metadata()
    if(!hasAlpha||w!==h||w%2||w<2*cell) throw Error('Image non conforme '+file)
    const rgba=await png.clone().raw().toBuffer()
    for(let i=3;i<rgba.length;i+=4){
      if(rgba[i]<80)continue
      const x=(i>>2)%w,y=Math.floor((i>>2)/w)
      if(x<w/2+1||y<w/2+1||x>=w-1)throw Error('Bras hors champ '+name+' '+f+' '+x+','+y)
    }
    const cut=await png.extract({left:w/2,top:h/2,width:w/2,height:h/2}).resize(cell).png().toBuffer()
    parts.push({input:cut,top:0,left:(f-1)*cell})
  }
  const sheet=sharp({create:{width:cell*16,height:cell,channels:4,background:'#00000000'}})
  const info=await sheet.composite(parts).webp({quality:86,alphaQuality:89,effort:5}).toFile(path.join(target,file))
  console.log(name,Math.round(info.size/1024)+' Kio')
}
for(const state of ['aqua','rose','green','red']){
  for(const height of ['up','down']){
    const id=height+'-'+state
    const desk=sharp(path.join(input,id+'.png'))
    const {width:w,height:h,hasAlpha}=await desk.metadata()
    if(w!==1050||h!==580||!hasAlpha)throw Error('Console non conforme '+id)
    const info=await desk.resize(840,464).webp({quality:93,alphaQuality:95,effort:6})
      .toFile(path.join(target,id+'.webp'))
    console.log(id,Math.round(info.size/1024)+' Kio')
  }
}
