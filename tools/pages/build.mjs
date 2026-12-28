import {build} from 'vite'
import {fileURLToPath} from 'node:url'
import {join,relative,sep} from 'node:path'
import {lstat,readdir,readFile} from 'node:fs/promises'
import {pagesPath,siteOrigin} from '../../game/addresses.ts'

const root=fileURLToPath(new URL('.',import.meta.url))
const publicDir=join(root,'../../public')
const outDir=join(root,'../../out',pagesPath)

// Refuser tout fichier inattendu avant de copier les ressources du jeu.
const media=/^(?:favicon\.svg|(?:cast|buzzer|studio)\/[a-z0-9/-]+\.webp|sounds\/[a-z-]+\.mp3|fonts\/[\w-]+(?:\.woff2|-OFL\.txt))$/
const files=await readdir(publicDir,{recursive:true})
const assets=[]
for(const name of files){
  const item=await lstat(join(publicDir,name))
  if(item.isDirectory())continue
  if(!item.isFile()||!media.test(name.split(sep).join('/')))throw Error('Ressource non prévue : '+name)
  assets.push(name)
}

const result=await build({
  configFile:false,root,base:pagesPath,publicDir,
  css:{postcss:{plugins:[]}},
  build:{outDir,emptyOutDir:true,sourcemap:false,target:'es2022'}
})
// Le code de validation, les listes et les accès D1 restent sur le serveur.
const parts=result.output.filter(p=>p.type==='chunk')
for(const part of parts)for(const path of Object.keys(part.modules)){
  if(/\/(?:app\/api|worker|db|game\/data)\/|\/game\/(?:directory|engine|history|validation|rarity|roomAccess)\./.test(path.replaceAll('\\','/')))
    throw Error('Module serveur dans le client : '+relative(root,path))
}
const js=parts.map(p=>p.code).join('\n')
const html=await readFile(join(outDir,'index.html'),'utf8')
if(!js.includes(siteOrigin)||!js.includes('/api/room')||!html.includes(pagesPath+'assets/'))
  throw Error('Vérifier le chemin du jeu et de son API')
if(/["'`\x28]\/(?:studio|cast|sounds|buzzer|fonts)\//.test(js))
  throw Error('Une ressource du jeu vise la racine du portfolio')
for(const file of result.output.filter(p=>p.fileName.endsWith('.css'))){
  for(const entry of String(file.source).matchAll(/url\(["']?(\/[^"')]+)/g))
    if(!entry[1].startsWith(pagesPath))throw Error('Ressource CSS hors du jeu : '+entry[1])
}
for(const match of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)){
  if(!match[1].startsWith(pagesPath))throw Error('Lien hors du jeu : '+match[1])
}
console.log(assets.length+' ressources publiques dans '+relative(process.cwd(),outDir))
