// Pages serves separate documents. Keep the public URL on /?theme=… in each one.
(() => {
 const view=document.currentScript.dataset.view;
 const url=new URL(location.href);
 if(url.searchParams.has('projets')){
  const family=url.searchParams.get('projets');
  const first={jeux:'kikalmo',cinema:'la-commune',maison:'strate-3d',metier:'market-plus',automatisation:'fusion',cartes:'atlas',donnees:'bodyos',atelier:'inktober'};
  url.hash=Object.hasOwn(first,family)?first[family]:'work';
  url.searchParams.delete('projets');
  history.replaceState(history.state,'',url.href);
 }
 if(view==='curseurs'){
  const requested=url.searchParams.get('theme');
  if(!['chrome','points','dossier'].includes(requested))return;
  document.documentElement.dataset.routing=requested;
  document.documentElement.style.visibility='hidden';
  url.pathname='/'+requested+'/';
  location.replace(url.href);
 }else{
  url.pathname='/';
  url.searchParams.set('theme',view);
  history.replaceState(history.state,'',url.href);
 }
})();
