// Assemblage des séquences transparentes produites par studio.py --motion.
// Node 22.13+ et sharp 0.35.x. Aucune ressource externe au moment du jeu.
import {mkdir, readdir} from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const [input, ...requested]=process.argv.slice(2)
if(!input) throw Error('Indiquer le répertoire des séquences PNG de Blender.')
const base='public/cast'
const names=requested.length?requested:(await readdir(base)).filter(f=>/^[a-z]+\.webp$/.test(f)&&!['aqua.webp','rose.webp'].includes(f)).map(f=>path.parse(f).name)
const frames=64, ms=50
const profiles=[
  {folder:'stage',width:544,count:64,quality:76},
  {folder:'mini',width:216,count:48,quality:66},
]
sharp.concurrency(3)
sharp.cache(false)

async function encode(name,profile) {
  const {folder,width,count,quality}=profile
  const pathOut=path.join(base,folder,name+'.webp')
  const rgba=Buffer.allocUnsafe(width*width*4*count)
  const delay=[]
  const edge={left:width,right:width,top:width}
  for(let i=0;i<count;i++){
    const frame=1+Math.floor(i*frames/count)
    const source=path.join(input,name,String(frame).padStart(3,'0')+'.png')
    const pic=sharp(source)
    const meta=await pic.metadata()
    if(!meta.hasAlpha||meta.width!==meta.height||meta.width<width)throw Error('Image non conforme '+source)
    const pixels=await pic.resize(width).raw().toBuffer()
    pixels.copy(rgba,i*pixels.length)
    // Un buste sort par le bas de l’image, mais jamais par les trois autres côtés.
    if(folder==='stage'){
      const visible=(x,y)=>pixels[(y*width+x)*4+3]>100
      for(let y=0;y<width;y++){
        for(let x=0;x<edge.left;x++) if(visible(x,y)) edge.left=x
        for(let x=0;x<edge.right;x++) if(visible(width-1-x,y)) edge.right=x
        if(y<edge.top) for(let x=0;x<width;x++) if(visible(x,y)){edge.top=y;break}
      }
    }
    const ends=n=>Math.round(n*ms*frames/count)
    delay.push(ends(i+1)-ends(i))
  }
  await mkdir(path.dirname(pathOut),{recursive:true})
  const raw={width,height:width*count,channels:4,pageHeight:width}
  const out=await sharp(rgba,{raw}).webp({quality,effort:4,loop:0,alphaQuality:55,delay}).toFile(pathOut)
  const info=await sharp(pathOut,{animated:true}).metadata()
  if(!info.hasAlpha||info.loop!==0||info.pages!==count||info.pageHeight!==width||
    info.delay.reduce((a,b)=>a+b,0)!==frames*ms) throw Error('Boucle non conforme '+pathOut)
  if(folder==='stage') console.log(name,edge)
  console.log(pathOut,Math.round(out.size/1024)+' Kio')
}

for(const name of names) {
  if(!/^[a-z]+$/.test(name)) throw Error('Identifiant invalide')
  for(const profile of profiles) await encode(name,profile)
}
