import {pagesOrigin,siteOrigin} from './addresses.ts'

// Seul le client GitHub Pages peut contacter la salle depuis une autre origine.
// Les jetons restent dans les messages JSON. Aucun cookie intersite n'est utilisé.
export function acceptsRoomPost(request:Request){
  const type=request.headers.get('Content-Type')?.split(';',1)[0].trim().toLowerCase()
  if(type!=='application/json')return false
  const origin=request.headers.get('Origin')
  if(origin===pagesOrigin)return true
  return request.headers.get('Sec-Fetch-Site')!=='cross-site'&&
    (origin===null||origin===new URL(request.url).origin||origin===siteOrigin)
}

export function roomHeaders(request:Request){
  const headers=new Headers({'Cache-Control':'private, no-store','Vary':'Origin'})
  if(request.headers.get('Origin')===pagesOrigin)headers.set('Access-Control-Allow-Origin',pagesOrigin)
  return headers
}

export function roomPreflight(request:Request){
  const headers=new Headers({Allow:'OPTIONS, POST',Vary:'Origin, Access-Control-Request-Method, Access-Control-Request-Headers'})
  const method=request.headers.get('Access-Control-Request-Method')
  const fields=request.headers.get('Access-Control-Request-Headers')?.toLowerCase().split(',')??[]
  if(!method)return new Response(null,{status:204,headers})
  if(request.headers.get('Origin')!==pagesOrigin||method!=='POST'||
    fields.some(field=>field.trim()!=='content-type'))return new Response(null,{status:403,headers})
  headers.set('Access-Control-Allow-Origin',pagesOrigin)
  headers.set('Access-Control-Allow-Methods','POST')
  headers.set('Access-Control-Allow-Headers','Content-Type')
  headers.set('Access-Control-Max-Age','600')
  return new Response(null,{status:204,headers})
}
