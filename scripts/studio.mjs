import { catalogue } from './selection.mjs';

// Le catalogue possède les textes, les liens publics et les dessins des quatre vues.
// Une même présentation fonctionne dans l’accueil et sur sa page partageable.
const text = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const base = '/portfolio-assets/studio/';
const assets = `<link rel="stylesheet" href="${base}studio.css?v=1">
<script type="module" src="${base}studio.mjs?v=2"></script>`;
const list = [
  ['rewind','Vidéoclub 3D', 'Choisis un film et retourne le boîtier pour découvrir le verso.',
    'Visiter le club', 'https://rewind-videoclub.emmanuel-galland117.chatgpt.site/?demo=1'],
  ['mue','Robot modulaire', 'Fais glisser la maquette ou utilise les flèches pour la tourner.'],
  ['fracture','Atelier d’image', 'Écarte les morceaux puis change la découpe pour créer un autre motif.',
    'Ouvrir l’atelier', '/fracture/'],
  ['folio','Sélection de projets', 'Marque tes projets préférés, puis retrouve ta sélection dans la démo complète.',
    'Essayer Folio', '/projets/folio/collection/'],
  ['vigie','Veille emploi', 'Choisis une offre fictive pour consulter son historique et l’ajouter aux favoris.'],
  ['strate-3d','Impression 3D', 'Change de bobine et lance une fabrication avec le stock de démonstration.'],
].map(([id, category, hint, action, href]) => {
  const item = catalogue.find(p => p.id === id);
  const slug = item.href.split('/')[2];
  return { ...item, category, hint, slug, cta: action, target: href };
});
const mark = p => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${p.mark}"/></svg>`;
const arrow = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19 19 5M6 5h13v13" stroke="currentColor" fill="none" stroke-width="2"/></svg>`;

function presentation(p, full) {
  const title = full ? 'h1' : 'h3';
  const action = full ? p.target : p.href;
  const external = action?.startsWith('https:');
  const label = full ? p.cta : 'Voir en grand';
  return `<div class="st-caption">
      <span class="st-topic">${text(p.category)}</span>
      <${title} class="st-title">${text(p.title)}</${title}>
      <p class="st-summary">${text(p.summary)}</p>
      <p class="st-hint">${text(p.hint)}</p>
      <div class="st-actions">${action ? `<a class="st-open" href="${text(action)}"${external?' target="_blank" rel="noopener noreferrer"':''}>${text(label)} ${arrow}</a>` : ''}
        <a class="st-source" href="${text(p.source)}" target="_blank" rel="noopener noreferrer">Code source ${arrow}</a>
      </div>
    </div>
    <div class="st-view" data-scene-name="${p.slug}" data-project-anchor="${p.anchor}" role="group" aria-label="${text(p.title)} · Démonstration interactive">
      <img class="st-poster" src="${text(p.cover)}" alt="${text(p.title+' · '+p.category)}"${full?'':' loading="lazy"'} decoding="async">
      <div class="st-stage"></div>
    </div>`;
}

function studio(current, full = false) {
  const tabs = list.map(p => `<a href="${p.href}" data-exhibit="${p.slug}"${p===current?' aria-current="'+(full?'page':'true')+'"':''}>${mark(p)}<span>${text(p.title)}</span></a>`).join('');

  return `<section id="demos" class="studio${full?' st-full':''}" aria-label="Démonstrations interactives">
    <div class="st-nav">
      <span class="st-label">À l’affiche</span>
      <nav class="st-tabs" aria-label="Choisir une démonstration">${tabs}</nav>
    </div>
    <div class="st-board">${presentation(current,full)}</div>
  </section>`;
}

export const studioAssetsHtml = assets;
export const studioHtml = studio(list[0]);
export function publishStudios(save) {
  const panels = Object.fromEntries(list.map(p => [p.slug,presentation(p,false)]));
  save('portfolio-assets/studio/panels.mjs','export default '+JSON.stringify(panels).replaceAll('<','\\u003c')+';\n');
  for (const p of list) {
    save('projets/'+p.slug+'/index.html', `<!doctype html>
<html lang="fr" class="studio-page">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#09090b">
  <meta name="description" content="${text(p.summary)}">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'">
  <title>${text(p.title)} · ${text(p.category)} — Emmanuel Galland</title>
  <link rel="canonical" href="https://egalland.github.io${p.href}">
  <link rel="icon" href="/games/manette.svg">
  <meta property="og:image" content="https://egalland.github.io${text(p.cover)}">
  ${assets}
</head>
<body>
  <header class="st-top">
    <a class="st-brand" href="/"><b aria-hidden="true">eg.</b> Emmanuel Galland</a>
    <a href="/#${p.anchor}" class="st-back"><span aria-hidden="true">←</span> Retour au portfolio</a>
  </header>
  <main>
    ${studio(p,true)}
    <noscript>Active JavaScript pour manipuler la démonstration.</noscript>
  </main>
</body>
</html>
`);
  }
}
