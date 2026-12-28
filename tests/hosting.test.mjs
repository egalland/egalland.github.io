import test from 'node:test'
import assert from 'node:assert/strict'
import {gameLink,pagesOrigin,pagesPath,siteOrigin,roomEndpoint} from '../game/addresses.ts'
import {acceptsRoomPost,roomHeaders,roomPreflight} from '../game/roomAccess.ts'

const pages='https://egalland.github.io/games/greenroom/'
const server='https://green-room.emmanuel-galland117.chatgpt.site'
const code='EZT79K'
test('Les deux adresses jouent avec la même API, le développement reste local',()=>{
  assert.equal(pagesOrigin+pagesPath,pages)
  assert.equal(siteOrigin,server)
  for(const host of [pagesOrigin,server]){
    assert.equal(new URL(roomEndpoint(host),host).href,server+'/api/room')
  }
  assert.equal(roomEndpoint('http://127.0.0.1:5182'),'/api/room')
})
test('Partage et retour conservent le chemin du jeu, sans recopier de paramètre privé',()=>{
  for(const root of [server+'/',pages]){
    for(const entry of [root,root+'index.html',root.slice(0,-1)]){
      const current=entry+'?salon=ZZZ222&source=essai#joueur'
      const invite=gameLink(current,code)
      assert.equal(invite,root+'?salon='+code)
      assert.equal(gameLink(invite),root)
      const solo=gameLink(current,code,true)
      assert.equal(solo,root+'?solo=1')
      assert.equal(gameLink(solo),root)
      assert.equal(gameLink(solo,code),invite)
      assert.equal(gameLink(current),root)
    }
  }
})
const api=server+'/api/room'
function request(origin=pagesOrigin,site='cross-site',type='application/json'){
  const headers={'Content-Type':type}
  if(origin!==null)headers.Origin=origin
  if(site)headers['Sec-Fetch-Site']=site
  return new Request(api,{method:'POST',headers})
}
const ask=(origin=pagesOrigin,method='POST',fields='Content-Type')=>roomPreflight(new Request(api,{
  method:'OPTIONS',headers:{Origin:origin,'Access-Control-Request-Method':method,'Access-Control-Request-Headers':fields}
}))
test('La prérequête du navigateur autorise le POST JSON depuis le portfolio sans cookie',()=>{
  const result=ask()
  assert.equal(result.status,204)
  assert.equal(result.headers.get('Access-Control-Allow-Origin'),pagesOrigin)
  assert.equal(result.headers.get('Access-Control-Allow-Headers'),'Content-Type')
  assert.equal(result.headers.get('Access-Control-Allow-Methods'),'POST')
  assert.ok(+result.headers.get('Access-Control-Max-Age')>=60)
  assert.ok(!result.headers.has('Access-Control-Allow-Credentials'))
  assert.match(result.headers.get('Vary'),/Origin/)
  assert.equal(ask(pagesOrigin,'DELETE').status,403)
  assert.equal(ask(pagesOrigin,'POST','Content-Type, X-Test').status,403)
})
test('Les commandes du jeu et ses messages d’erreur sont lisibles sur GitHub Pages',()=>{
  const req=request()
  assert.ok(acceptsRoomPost(req))
  assert.ok(acceptsRoomPost(request(pagesOrigin,'cross-site','application/json; charset=utf-8')))
  assert.ok(acceptsRoomPost(request(server,'same-origin')))
  assert.ok(acceptsRoomPost(request(null,null)))
  const headers=roomHeaders(req)
  assert.equal(headers.get('Access-Control-Allow-Origin'),pagesOrigin)
  assert.ok(!headers.has('Access-Control-Allow-Credentials'))
  assert.equal(headers.get('Vary'),'Origin')
  assert.match(headers.get('Cache-Control'),/no-store/)
  for(const type of ['text/plain','application/jsonp','multipart/form-data']){
    assert.ok(!acceptsRoomPost(request(pagesOrigin,'cross-site',type)))
  }
})
test('Aucune autre origine distante ne reçoit une autorisation du serveur',()=>{
  for(const origin of ['null','https://autre.github.io','https://egalland.github.io.exemple.fr','http://egalland.github.io']){
    assert.equal(ask(origin).status,403)
    assert.ok(!ask(origin).headers.has('Access-Control-Allow-Origin'))
    assert.ok(!acceptsRoomPost(request(origin)))
    assert.ok(!acceptsRoomPost(request(origin,null)))
    assert.ok(!roomHeaders(request(origin)).has('Access-Control-Allow-Origin'))
  }
  assert.ok(!acceptsRoomPost(request(null,'cross-site')))
})
