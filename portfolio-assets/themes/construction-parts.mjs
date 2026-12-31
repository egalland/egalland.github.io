// Une seule prise par bloc. Les pièces d’une carte sont posées par le même
// curseur pour conserver la zone cliquable, la grille et l’ordre de lecture.
const targets = [
  '.editable', '.hero-art', '.hero-copy .eyebrow', '.hero-copy h1',
  '.hero-copy .actions > a', '.arcade-banner', '.section-heading h2',
  '.work-subjects > a', '.st-nav', '.st-board', '.project-links', '.project-copy > .source-action',
  '.related-works > h3', '.related-piece', '.open-arcade',
  '.inktober-copy > .source-action', '.section-marker', '.hero-bottom'
].join(',');
export const controls='a[href],summary,input,textarea,select,button,[contenteditable]';

export function buildingBlocks(main,accept){
  const blocks=new Set([...main.querySelectorAll(targets)].filter(accept));
  // Un sous-élément peut lui aussi être éditable, par exemple dans une carte.
  return [...blocks].filter(el=>{
    for(let p=el.parentElement;p&&p!==main;p=p.parentElement)if(blocks.has(p))return false;
    return true;
  });
}

export function blueprint(el){
  const live=el.matches(controls)||!!el.querySelector(controls);
  const title=el.matches('h1,h2,h3');
  // Les légendes flex ont plusieurs segments indépendants. Les dévoiler en
  // balayant la ligne évite les fragments de texte anonymes sous WebKit.
  const label=el.matches('.eyebrow,.related-works > h3');
  const type=!live&&!label&&el.matches('h1,h2,h3,p,.project-window,.tags,.inktober-board');
  const opening=!!el.closest('.hero');
  let category=title?'TITRE':(type||label)?'TEXTE':live?'LIEN':'BLOC';
  let parts=[];
  let ribbon=null;
  if(el.matches('.hero-art')){
    category='TRACÉ';
    ribbon=el.querySelector('.signature-contours');
  }else if(el.matches('.arcade-banner')){
    category='GAMES';
    parts=el.querySelectorAll('.arcade-copy > *, .arcade-cast img, .arcade-enter');
  }else if(el.matches('.st-nav')){
    category='SÉLECTION';
    parts=el.querySelectorAll('.st-label,.st-tabs a');
  }else if(el.matches('.st-board')){
    category='DÉMO';
    parts=el.children;
  }else if(el.matches('.related-piece,.open-arcade')){
    category='PROJET';
    parts=el.querySelectorAll('.piece-art,.piece-text > *');
  }else if(el.matches('.lab-card')){
    category='ATELIER';
    parts=el.querySelectorAll('.lab-card-top,.lab-art,h3,p,.lab-type,.source-action');
  }else if(el.matches('.inktober-board')){
    category='CALENDRIER';
    parts=el.querySelectorAll('.inktober-board-heading,.inktober-days > span');
  }else if(el.matches('.project-window')){
    category='FENÊTRE';
    parts=el.children;
  }else if(el.matches('.project-meta,.tags,.practice-row,.project-links,.actions')){
    parts=el.children;
  }
  // Au premier écran, donner la priorité au nom et au dessin, même si d'autres
  // sections sont visibles sur un écran vertical. Décaler ensuite les actions.
  const priority=!opening?0:el.matches('h1')?5:ribbon?4:label?3:el.matches('.arcade-banner')?1:2;
  return {category,live,type,label,opening,priority,parts:[...parts],ribbon};
}

// Le tracé se fait sur les vraies courbes de la signature (pathLength=100).
// Le premier contour guide la pointe. Les suivants le rejoignent en éventail.
export function ribbonGuide(group){
  const contour=document.getElementById('ribbon-contour');
  const first=group.firstElementChild;
  const svgMatrix=first.ownerSVGElement.getCTM(),curveMatrix=first.getCTM();
  if(!svgMatrix||!curveMatrix)return ()=>null;
  const transform=svgMatrix.inverse().multiply(curveMatrix);
  const view=first.ownerSVGElement.viewBox.baseVal;
  const length=contour.getTotalLength();
  const samples=Array.from({length:121},(_,i)=>{
    const point=contour.getPointAtLength(length*i/120).matrixTransform(transform);
    return {x:(point.x-view.x)/view.width,y:(point.y-view.y)/view.height};
  });
  return progress=>samples[Math.round(Math.min(1,progress/.76)*120)];
}

// La surbrillance masque seulement les lettres encore à écrire. Aucun remplacement
// des nœuds, même au milieu d’un mot, pour garder la césure et la sélection natives.
export class Ink {
  constructor(){
    if(!globalThis.CSS?.highlights||!globalThis.Highlight)return;
    this.unwritten=new Highlight();
    CSS.highlights.set('cursor-ink',this.unwritten);
  }
  prepare(unit,nodes){
    for(const text of nodes){
      const range=document.createRange();
      range.selectNodeContents(text);
      const start=unit.letters.length;
      let offset=0;
      for(const ch of text.data){
        offset+=ch.length;
        unit.letters.push({text,offset});
      }
      unit.textRecords.push({range,text,start,end:unit.letters.length});
      this.unwritten.add(range);
    }
    unit.caret=document.createRange();
  }
  write(unit,next){
    for(const {range,text,start,end} of unit.textRecords){
      // Un Range réduit à sa borne finale peut encore peindre la ligne sous WebKit.
      if(next>=end){this.unwritten.delete(range);continue;}
      const offset=next<=start?0:unit.letters[next-1].offset;
      if(!this.unwritten.has(range))this.unwritten.add(range);
      if(range.startOffset!==offset)range.setStart(text,offset);
    }
  }
  position(unit,letter){
    const range=unit.caret;
    const previous=unit.letters[unit.written-2];
    range.setStart(letter.text,previous?.text===letter.text?previous.offset:0);
    range.setEnd(letter.text,letter.offset);
    return range.getBoundingClientRect();
  }
  clear(unit){
    for(const {range} of unit.textRecords)this.unwritten.delete(range);
    unit.caret=null;
  }
  destroy(){
    if(this.unwritten)CSS.highlights.delete('cursor-ink');
  }
}
