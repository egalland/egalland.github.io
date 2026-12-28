// Les deux façades jouent sur le même serveur. Une invitation ne contient
// que le code public du salon, jamais le jeton du joueur ni d'autres paramètres.
export const pagesOrigin='https://egalland.github.io'
export const pagesPath='/games/greenroom/'
export const siteOrigin='https://green-room.emmanuel-galland117.chatgpt.site'

export function roomEndpoint(origin:string){
  return origin===pagesOrigin?siteOrigin+'/api/room':'/api/room'
}

export function gameLink(current:string,code?:string,solo=false){
  const base=new URL(current)
  const url=new URL(base.pathname===pagesPath.slice(0,-1)?pagesPath:'./',base)
  if(solo)url.searchParams.set('solo','1')
  else if(code)url.searchParams.set('salon',code)
  return url.href
}
