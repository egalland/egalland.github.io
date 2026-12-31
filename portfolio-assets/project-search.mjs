import catalogue from './selection-data.mjs?v=expo1';

const clean=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const index=catalogue.map(item=>{
 const titles=[item.title,item.short,item.id].map(clean);
 if(item.id==='kikalmo')titles.push('kickalmo');
 if(item.section==='jeux')titles.push('games');
 // Le projet STI3D conserve son ancienne ancre et ses deux graphies.
 if(item.id==='strate-3d')titles.push('sti 3d');
 titles.push(...titles.map(title=>title.replaceAll(' ','')));
 return {item,titles,all:clean([...titles,item.family,item.summary,...item.tags].join(' '))};
});

export function searchProjects(text,three=false){
 const query=clean(text),tokens=query.split(' ');
 const rank=entry=>!query?0:entry.titles.includes(query)?0:entry.titles.some(title=>title.startsWith(query))?1:
  entry.titles.some(title=>title.includes(query))?2:3;
 return index.filter(({item,all})=>(!three||item.tags.includes('3D'))&&tokens.every(token=>all.includes(token)))
  .sort((a,b)=>rank(a)-rank(b)).map(e=>e.item);
}
