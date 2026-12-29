// Une seule liste de destinations pour les miniatures et le sommaire.
export function connectJourney(select) {
 const footer=document.querySelector('.journey');
 const groups=footer.querySelector('.journey-groups');
 const strip=footer.querySelector('.journey-frames');
 const buttons=[...groups.children];
 const links=[...strip.children];
 const opener=footer.querySelector('.journey-all');
 const index=footer.querySelector('#journey-index');
 const list=index.querySelector('.journey-sections');
 const reduced=()=>document.documentElement.dataset.motion==='paused';
 let current=-1;

 const sections=buttons.map(button=>{
  const group=document.createElement('div'),label=document.createElement('h3');
  label.textContent=button.textContent;
  group.append(label);
  list.append(group);
  return group;
 });
 const contents=links.map(link=>{
  const row=link.cloneNode(false);
  row.removeAttribute('data-frame');
  row.dataset.start=link.dataset.frame;
  const number=document.createElement('small');
  number.textContent=String(+link.dataset.frame+1).padStart(2,'0');
  row.append(number,link.title);
  sections[+link.dataset.part].append(row);
  return row;
 });
 opener.addEventListener('click',()=>{
  if(index.open)return;
  index.showModal();
  const active=contents[Math.max(0,current)];
  active.focus({preventScroll:true});
  active.scrollIntoView({block:'nearest',behavior:'instant'});
 });
 index.querySelector('button').addEventListener('click',()=>index.close());
 index.addEventListener('click',e=>{
  if(e.target!==index)return;
  const r=index.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)index.close();
 });
 index.addEventListener('keydown',e=>{
  e.stopPropagation();
  const i=contents.indexOf(document.activeElement);
  const target={ArrowDown:i+1,ArrowRight:i+1,ArrowUp:i-1,ArrowLeft:i-1,Home:0,End:contents.length-1}[e.key];
  if(target===undefined||e.altKey||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  contents[Math.min(contents.length-1,Math.max(0,target))].focus();
 });
 footer.addEventListener('click',e=>{
  const link=e.target.closest('a[data-frame],a[data-start]');
  if(!link||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
  e.preventDefault();
  e.stopPropagation();
  if(index.open)index.close();
  select(Number(link.dataset.frame??link.dataset.start));
 });

 function markEdges(row){
  row.toggleAttribute('data-before',row.scrollLeft>1);
  row.toggleAttribute('data-after',row.scrollLeft+row.clientWidth<row.scrollWidth-1);
 }
 for(const row of [strip,groups]){
  row.addEventListener('scroll',()=>markEdges(row),{passive:true});
  row.addEventListener('wheel',event=>{
   if(event.ctrlKey||event.metaKey||event.shiftKey||row.scrollWidth<=row.clientWidth+1)return;
   if(Math.abs(event.deltaY)<=Math.abs(event.deltaX))return;
   event.preventDefault();
   row.scrollLeft+=event.deltaY*(event.deltaMode===1?25:event.deltaMode===2?row.clientWidth:1);
  },{passive:false});
  row.addEventListener('keydown',event=>{
   if(event.ctrlKey||event.metaKey||event.altKey)return;
   const items=[...row.children],at=items.indexOf(event.target);
   const target={ArrowLeft:at-1,ArrowRight:at+1,Home:0,End:items.length-1}[event.key];
   if(target===undefined||at<0)return;
   event.preventDefault();
   event.stopPropagation();
   const link=items[Math.max(0,Math.min(items.length-1,target))];
   link.focus({preventScroll:true});
   link.click();
  });
 }

 function reveal(row,active,smooth) {
  markEdges(row);
  if(row.scrollWidth<=row.clientWidth+1)return;
  const r=active.getBoundingClientRect(),parent=row.getBoundingClientRect();
  const center=row.scrollLeft+r.left-parent.left+(r.width-row.clientWidth)/2;
  row.scrollTo({left:center,behavior:smooth&&!reduced()?'smooth':'instant'});
 }
 function activate(n,smooth=true) {
  if(!links[n])return;
  const part=Number(links[n].dataset.part);
  for(const [items,i] of [[links,n],[buttons,part],[contents,n]]){
   for(const node of items){
    if(node===items[i])node.setAttribute('aria-current','step');
    else node.removeAttribute('aria-current');
    node.tabIndex=node===items[i]||items===contents?0:-1;
   }
  }
  reveal(strip,links[n],current>=0&&smooth);
  reveal(groups,buttons[part],current>=0&&smooth);
  current=n;
 }
 const resize=new ResizeObserver(()=>{if(current>=0)activate(current,false)});
 resize.observe(strip);
 resize.observe(groups);
 document.fonts.ready.then(()=>{if(current>=0)activate(current,false)});
 return {activate,get open(){return index.open},get group(){return buttons[+links[current]?.dataset.part]?.hash}};
}
