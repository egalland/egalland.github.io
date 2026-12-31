import fs from 'node:fs';
import {catalogue} from './selection.mjs';

const games = JSON.parse(fs.readFileSync(new URL('../portfolio/games.json',import.meta.url),'utf8'));
const projects = new Map(catalogue.map(p=>[p.id,p]));
const esc = s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const base = '../portfolio-assets/selection/';
const icon = id=>`<svg aria-hidden="true"><use href="#${id}"/></svg>`;
export const arcade = games.map(game=>{
 const project=projects.get(game.id);
 const field=game.modes.includes('terrain');
 const title=project?.title || game.title;
 const url=field ? '../#'+project.anchor : project?.href || game.href || '/'+game.id+'/';
 // Le catalogue du portfolio reste la source des adresses partagées.
 const href=url.startsWith('/games/')?url.slice('/games/'.length):url.startsWith('/')?'..'+url:url;
 if(!title || !/^(?:\.\.\/|[a-z-]+\/$|https:\/\/)/.test(href))throw Error('Jeu incomplet '+game.id);
 return {...game,field,title,href};
});
export const onlineCount=arcade.filter(g=>!g.field).length;

function art(game,index){
 const img=(path,cls)=>`<img class="${cls}" src="${esc(path)}" alt="" draggable="false"${index<4?'':' loading="lazy"'} decoding="async">`;
 const pic=(name,cls='scene')=>img(base+name+'.webp',cls);
 const poster=(title,second='')=>`<div class="poster">${title}${second?'<br><span>'+second+'</span>':''}</div>`;
 switch(game.id){
  case 'green-room':return ['cosmo','mochi','bulle'].map(name=>img('greenroom/cast/'+name+'.webp','alien '+name)).join('')+img('greenroom/studio/logo.webp','logo');
  case 'koban':return img('koban/genzo.webp','scene')+'<div class="paper"></div>'+img('koban/koban.webp','logo');
  case 'solvane':return pic('solvane','scene')+poster('Solvane');
  case 'plan-large':return pic('plan-large')+poster('Plan','Large');
  case 'kikalmo':return pic('kikalmo-avatar','puppet')+pic('kikalmo','logo');
  case 'cineboom':return pic('clap','clap')+pic('popcorn','popcorn')+pic('cineboom','logo');
  case 'spectra':return pic('spectra')+['red','blue','yellow','white'].map(name=>img(base+'gem-'+name+'.svg','gem '+name)).join('')+poster('Spectra');
  case 'dames-de-porcelaine':return pic('dames')+poster('Dames de','porcelaine');
  case 'labyrinthe-mouvant':return pic(game.id)+poster('Labyrinthe','mouvant');
  case 'cactocalypse':return pic('scarabee','beetle')+pic('scorpion','scorpion')+pic('cactocalypse','cactus')+poster('Cactocalypse');
  case 'ghost-slap':return pic('ghost-slap','ghosts')+poster('Ghost','Slap');
  case 'pas-maladroits':return pic(game.id)+poster('Pas','maladroits');
  case 'la-fronde-de-cthulhu':return pic('rlyeh')+pic('ancien','ancient')+poster('La fronde de','Cthulhu');
  case 'le-garde-du-pont':return pic('garde')+poster('Le garde','du pont');
  case 'one-more-thing':return pic(game.id)+poster('One More','Thing');
  case 'engin-dispano':return pic(game.id)+poster('Engin','Dispano Tycoon');
  case 'reliquaire':return pic(game.id)+poster('Le','Reliquaire');
  default:throw Error('Affiche manquante pour '+game.id);
 }
}

export const arcadeCardsHtml=arcade.map((g,index)=>{
 const {id,title,href,players,genre,summary,modes,field}=g;
 const action=field?'Voir la fiche':'Jouer';
 const headcount=esc(players).replace(/ joueurs$/,'<span class="players-label"> joueurs</span>');
 const symbol=field?'pin':modes.includes('multi')?'players':'user';
 return `      <a class="cover ${g.color}" href="${esc(href)}" id="${id}" data-modes="${modes.join(' ')}" data-color="${g.color}" aria-labelledby="${id}-title ${id}-action" aria-describedby="${id}-details">
        <div class="face" aria-hidden="true">
          <div class="spine"><span>${esc(title)}</span></div>
          <div class="front">
            <div class="seal"><img src="manette.svg" alt="" width="24" height="16"> EG ARCADE <span>${String(index+1).padStart(2,'0')}</span></div>
            <div class="art">${art(g,index)}</div>
          </div>
        </div>
        <div class="caption">
          <h2 id="${id}-title">${esc(title)}</h2>
          <div id="${id}-details">
            <div class="type"><span>${icon(symbol)}<span>${headcount}</span></span><b>·</b><span>${esc(genre)}</span></div>
            <p>${esc(summary)}</p>
          </div>
          <span class="cta" id="${id}-action">${icon(field?'pin':'play')}${action}</span>
        </div>
      </a>`;
}).join('\n');
