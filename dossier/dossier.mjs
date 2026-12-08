import {themeSwitch} from '/portfolio-assets/theme-switch.mjs?v=dossier2';
import {enableStripScroll} from '/chrome/strip-scroll.mjs';

const root = document.documentElement;
const cabin = document.querySelector('.lift-opening');
const shell = document.querySelector('.lift');
const room = document.querySelector('.lift-room');
const shaftTrack = cabin.querySelector('.shaft-track');
const scroller = room.querySelector('.room-scroller');
const stopsLayer = room.querySelector('.room-stops');
const stopTemplate = document.querySelector('#room-stop-template');
const roomNav = room.querySelector('.room-navigation');
const previousStop = roomNav.querySelector('[data-room-step="-1"]');
const nextStop = roomNav.querySelector('[data-room-step="1"]');
const detailBar = document.querySelector('.lift-details-bar');
const roomBack = detailBar.querySelector('.room-back');
const viewport = document.querySelector('.lift-viewport');
const main = viewport.querySelector('main');
const objectDetail = viewport.querySelector('.object-detail');
const objectTitle = objectDetail.querySelector('h2');
const objectContent = objectDetail.querySelector('.object-content');
const objectVisual = objectDetail.querySelector('.object-visual');
const photo = document.createElement('figure');
photo.className = 'object-photo';
const photoImage = document.createElement('div');
photoImage.setAttribute('aria-hidden', 'true');
const photoCaption = document.createElement('figcaption');
photo.append(photoImage, photoCaption);

const display = document.querySelector('.lift-display');
const consoleClose = document.querySelector('.console-close');
const consoleBackdrop = document.querySelector('.console-backdrop');
const panel = document.querySelector('.lift-buttons');
const indicator = document.querySelector('.lift-number');
const direction = document.querySelector('.lift-direction');
const readout = document.querySelector('.lift-readout');
const label = document.querySelector('.floor-label');
const announcement = document.querySelector('.lift-announcement');
const travel = document.querySelector('.lift-travel');
const down = travel.querySelector('[data-step="-1"]');
const up = travel.querySelector('[data-step="1"]');
const print = document.querySelector('#print-cv');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const updateLinks = themeSwitch();
const floors = [...panel.querySelectorAll('a')].map(link => ({
 link,
 id: link.hash.slice(1),
 number: link.dataset.floor,
 level: Number(link.dataset.level),
 name: link.querySelector('span').textContent,
 roomName: link.dataset.roomName,
 section: document.querySelector(link.hash)
}));
const serviced = floors.map(floor => floor.level).reverse();
const entrance = floors.findIndex(floor => floor.id === 'home');
const roomStops = {
 // Cible, titre et rectangle de l’objet en pourcentage de la fresque.
 home: [['profile', 'Bureau vitré · Profil', 25, 48, 16, 29], ['profile-role', 'Comptoir · Mon métier', 68, 61, 15, 18], ['print-cv', 'Salon · CV imprimable', 87, 63, 16, 15]],
 parcours: [['experience-1', 'Escalier bleu · Saint-Gobain', 26, 57, 20, 58], ['experience-2', 'Table de tri · Freelance frontend', 49, 59, 10, 20], ['experience-3', 'Chariot · Développeur React', 38, 60, 6, 18], ['experience-4', 'Classeurs · Freelance backend', 77, 67, 13, 43]],
 competences: [['skill-3', 'Souris géante · Développement web', 22, 63, 17, 30], ['skill-2', 'Étagère · Automatisation', 60, 57, 14, 24], ['formation', 'Terminaux · Formation', 92, 54, 14, 20], ['skill-1', 'Bureau · Tarif et données', 5, 58, 9, 18]],
 work: [['market-plus', 'Table de réunion · Market Plus', 31, 66, 16, 15], ['kikalmo', 'Moniteur · Kikalmo', 57, 58, 7, 16], ['maison', 'Écran de projection · Maison', 44, 44, 9, 19], ['bodyos', 'Vitrine · BodyOS', 72, 53, 14, 15], ['pills', 'Panneau · Pills', 93, 49, 6, 18]],
 atelier: [['livre', 'Fauteuil en papier · Atelier du livre', 27, 57, 16, 46], ['redim', 'Établi · Redim', 52, 70, 19, 26], ['atlas', 'Poste du fond · Atlas', 87, 58, 12, 19], ['inktober', 'Mur d’images · Inktober', 59, 43, 13, 16]],
 about: [['practice-1', 'Nuage · Animer', 27, 48, 15, 27], ['practice-2', 'Console du studio · Inventer', 68, 55, 8, 24], ['practice-3', 'Caméra · Relier', 53, 63, 9, 39], ['practice-4', 'Rack · Automatiser', 80, 57, 8, 22]],
 contact: [['contact-intro', 'Cabine vitrée · Contact', 20.5, 54, 9.5, 56], ['contact-github', 'Ventilation · GitHub', 89, 62, 11, 29]]
};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
const doorTime = 420;
cabin.style.setProperty('--door-time', doorTime + 'ms');

let current = entrance;
let passingLevel = 0;
let destination = entrance;
let trip = 0;
let closedAt = 0;
let shaftMotion;
let stops = [];
let stopIndex = 0;
let panProgress = 0;
let panWidth = 0;
let panRange = 0;
let detailTrigger;
let suppressHotspotClick = false;

const maxPan = () => Math.max(0, scroller.scrollWidth - scroller.clientWidth);
const panBlocked = () => Boolean(cabin.dataset.travel || cabin.hasAttribute('data-details') || shell.dataset.console);
const floorAt = level => floors.find(floor => floor.level === level);
const displayLevel = level => floorAt(level)?.number ?? String(level);

function syncPanorama() {
 const distance = maxPan();
 panProgress = distance ? Math.max(0, Math.min(1, scroller.scrollLeft / distance)) : 0;
 stopIndex = Math.round(panProgress * 2);
 roomNav.style.setProperty('--pan-progress', (panProgress * 100) + '%');
 previousStop.setAttribute('aria-disabled', String(panProgress <= .005));
 nextStop.setAttribute('aria-disabled', String(panProgress >= .995));
}

function moveToStop(index, smooth = false) {
 const position = Math.max(0, Math.min(index, 2)) / 2;
 if (Math.abs(position - panProgress) <= .005 && smooth) return;
 scroller.scrollTo({
  left: maxPan() * position,
  behavior: smooth && !reducedMotion.matches ? 'smooth' : 'instant'
 });
 syncPanorama();
}

function renderStops(floor) {
 detailTrigger = undefined;
 stops = roomStops[floor.id].map(([id, name, x, y, width, height]) => {
  const stop = stopTemplate.content.firstElementChild.cloneNode(true);
  stop.dataset.target = id;
  stop.setAttribute('aria-label', name);
  stop.querySelector('.room-hotspot-label').textContent = name.split(' · ')[1];
  stop.style.left = x + '%';
  stop.style.top = y + '%';
  stop.style.width = width + '%';
  stop.style.height = height + '%';
  return stop;
 });
 stopsLayer.replaceChildren(...stops);

}

function targetFor(hash) {
 let id = hash.slice(1);
 try { id = decodeURIComponent(id); } catch {}
 id = ({chrome: 'home', 'market-interface': 'market-plus', 'kikalmo-personnage': 'kikalmo', 'kikalmo-interface': 'kikalmo', 'maison-reseaux': 'maison', 'bodyos-tendance': 'bodyos'})[id] || id;
 const target = document.getElementById(id);
 const section = target?.closest('.dossier-section');
 const index = floors.findIndex(floor => floor.section === section);
 return index >= 0 ? {index, target} : {index: entrance, target: floors[entrance].section};
}

function showObject(floor, target) {
 const stop = roomStops[floor.id].find(([id]) => id === target.id);
 const project = target.matches('.reel-entry');
 const separate = Boolean(stop) && !project;
 main.hidden = separate;
 objectDetail.hidden = !separate;
 cabin.toggleAttribute('data-project', project);
 floor.section.toggleAttribute('data-project-open', project);
 for (const entry of floor.section.querySelectorAll('.reel-entry')) entry.hidden = entry !== target;
 photo.remove();
 if (!stop) return separate;

 const [, caption, x, y, width, height] = stop;
 // Reveal the hotspot and a little of its surroundings in the same panorama.
 const cropWidth = width + 6;
 const cropHeight = height + 12;
 const left = Math.max(0, Math.min(100 - cropWidth, x - cropWidth / 2));
 const top = Math.max(0, Math.min(100 - cropHeight, y - cropHeight / 2));
 photoImage.style.aspectRatio = String(3 * cropWidth / cropHeight);
 photoImage.style.backgroundImage = 'url("/dossier/scenes/' + floor.id + '-panorama.webp")';
 photoImage.style.backgroundSize = (10000 / cropWidth) + '% ' + (10000 / cropHeight) + '%';
 photoImage.style.backgroundPosition = (100 * left / (100 - cropWidth)) + '% ' + (100 * top / (100 - cropHeight)) + '%';
 photoCaption.textContent = caption.split(' · ')[0];
 if (project) {
  target.querySelector('.project-screen').prepend(photo);
  return separate;
 }

 const copy = target.cloneNode(true);
 copy.removeAttribute('id');
 for (const item of copy.querySelectorAll('[id]')) item.removeAttribute('id');
 copy.querySelectorAll('h1, .cover-actions').forEach(item => item.remove());
 if (target.id === 'formation') copy.querySelector('h3')?.remove();
 if (target.id.startsWith('practice-')) {
  copy.querySelector('strong')?.remove();
  copy.querySelector('small')?.remove();
 }
 for (const link of copy.querySelectorAll('a[href^="#"]')) link.replaceWith(...link.childNodes);
 if (target === print) {
  copy.hidden = false;
  copy.addEventListener('click', () => window.print());
 }
 objectTitle.textContent = caption.split(' · ')[1];
 if (copy.matches('li')) objectContent.replaceChildren(...copy.childNodes);
 else if (target.id.startsWith('skill-')) {
  const skills = document.createElement('dl');
  skills.append(copy);
  objectContent.replaceChildren(skills);
 } else objectContent.replaceChildren(copy);
 objectVisual.replaceChildren(photo);
 return separate;
}

function setDetails(open) {
 cabin.toggleAttribute('data-details', open);
 detailBar.hidden = !open;
 viewport.inert = !open;
 room.inert = open;
}

function focusContent(target) {
 const heading = target.querySelector('h1, h2, h3') || target;
 heading.tabIndex = -1;
 heading.focus({preventScroll: true});
}

function setConsole(open) {
 if (open) {
  shell.dataset.console = 'expanded';
  (panel.querySelector('[aria-current]') || display).focus({preventScroll: true});
 } else {
  delete shell.dataset.console;
  if (panel.contains(document.activeElement) || travel.contains(document.activeElement) ||
      consoleClose === document.activeElement || consoleBackdrop === document.activeElement) {
   display.focus({preventScroll: true});
  }
 }
 display.setAttribute('aria-expanded', String(open));
 display.setAttribute('aria-label', open ? 'Fermer le plan de la tour' : 'Ouvrir le plan de la tour');
 display.title = open ? 'Revenir à la cabine' : 'Ouvrir le plan de la tour';
 consoleClose.hidden = !open;
 consoleBackdrop.hidden = !open;
 cabin.inert = open;
}

function showFloor({index, target}, {moveFocus, announce, reveal}) {
 current = index;
 const floor = floors[index];
 passingLevel = floor.level;
 for (const item of floors) {
  const active = item === floor;
  item.section.inert = !active;
  item.section.toggleAttribute('data-active-floor', active);
  if (active) item.link.setAttribute('aria-current', 'location');
  else item.link.removeAttribute('aria-current');
 }
 const newRoom = cabin.dataset.room !== floor.id;
 cabin.dataset.room = floor.id;
 cabin.dataset.doors = 'open';
 delete cabin.dataset.travel;
 delete cabin.dataset.shaft;
 shaftTrack.replaceChildren();
 indicator.textContent = floor.number;
 direction.textContent = 'Plan';
 readout.textContent = floor.level === 0 ? 'Rez-de-chaussée' : floor.name;
 label.textContent = (floor.level === 0 ? 'Rez-de-chaussée' : 'Étage ' + floor.number) + ' · ' + floor.roomName;
 if (newRoom) {
  renderStops(floor);
  const linkedStop = stops.find(stop => stop.dataset.target === target.id && target !== floor.section);
  scroller.scrollLeft = linkedStop ? linkedStop.offsetLeft - scroller.clientWidth / 2 : 0;
  syncPanorama();
 }
 const details = reveal || target !== floor.section;
 if (details) detailTrigger = stops.find(stop => stop.dataset.target === target.id);
 const separate = details && showObject(floor, target);
 setDetails(details);
 viewport.scrollTop = 0;
 if (details && !separate && target !== floor.section && !target.matches('.reel-entry')) {
  viewport.scrollTop = target.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
 }
 updateLinks(details && target.matches('.reel-entry') ? target.id : floor.id);
 if (moveFocus) {
  if (details) focusContent(separate ? objectDetail : target);
  else scroller.focus({preventScroll: true});
 }
 if (announce) announcement.textContent = floor.roomName + ' · ' + (floor.level === 0 ? 'Rez-de-chaussée' : 'Niveau ' + floor.number);
}

function prepareShaft(from, target, step) {
 const route = [];
 for (let level = from; level !== target.level + step; level += step) {
  const scene = document.createElement('div');
  scene.className = 'shaft-floor';
  scene.style.top = (from - level) * 100 + '%';
  const floor = level === target.level ? target : level === floors[current].level ? floors[current] : floorAt(level);
  scene.toggleAttribute('data-service', !floor);
  const asset = new URL('scenes/' + (floor ? floor.id + '-panorama' : 'shaft') + '.webp', import.meta.url);
  scene.style.backgroundImage = 'url("' + asset.href + '")';
  route.push(scene);
 }
 shaftTrack.replaceChildren(...route);
}

async function go(hash, {animate = true, moveFocus = false, announce = true, reveal = false} = {}) {
 const target = targetFor(hash);
 destination = target.index;
 const floor = floors[destination];
 const destinationLevel = serviced.indexOf(floor.level);
 down.setAttribute('aria-disabled', String(destinationLevel === 0));
 up.setAttribute('aria-disabled', String(destinationLevel === serviced.length - 1));
 const ticket = ++trip;
 const options = {moveFocus, announce, reveal};
 const from = passingLevel;
 const distance = Math.abs(floor.level - from);
 shaftMotion?.cancel();
 shaftMotion = undefined;
 if (!distance || !animate || reducedMotion.matches) {
  showFloor(target, options);
  return;
 }
 const step = Math.sign(floor.level - from);
 prepareShaft(from, floor, step);
 setDetails(false);
 room.inert = true;
 if (cabin.dataset.doors !== 'closed') closedAt = performance.now() + doorTime;
 cabin.dataset.doors = 'closed';
 cabin.dataset.travel = step > 0 ? 'up' : 'down';
 direction.textContent = step > 0 ? '↑' : '↓';
 readout.textContent = (step > 0 ? 'Montée' : 'Descente') + ' · ' + floor.number;
 const remaining = closedAt - performance.now();
 if (remaining > 0) await wait(remaining);
 if (ticket !== trip) return;
 cabin.dataset.shaft = '';
 const motion = shaftTrack.animate(
  [{transform: 'translateY(0)'}, {transform: 'translateY(' + step * distance * 100 + '%)'}],
  {duration: 300 + 240 * distance, easing: 'cubic-bezier(.42,.05,.58,.95)', fill: 'forwards'}
 );
 shaftMotion = motion;
 const updateIndicator = () => {
  if (shaftMotion !== motion || motion.playState === 'finished') return;
  const progress = motion.effect.getComputedTiming().progress ?? 0;
  const level = from + step * Math.round(progress * distance);
  if (level !== passingLevel) {
   passingLevel = level;
   indicator.textContent = displayLevel(level);
   label.textContent = level === 0 ? 'Rez-de-chaussée' : 'Étage ' + displayLevel(level);
  }
  requestAnimationFrame(updateIndicator);
 };
 requestAnimationFrame(updateIndicator);
 await motion.finished.catch(() => {});
 if (ticket !== trip) return;
 passingLevel = floor.level;
 indicator.textContent = floor.number;
 label.textContent = floor.level === 0 ? 'Rez-de-chaussée' : 'Étage ' + floor.number;
 await wait(130);
 if (ticket !== trip) return;
 motion.cancel();
 shaftMotion = undefined;
 showFloor(target, options);
}

function select(hash, options = {}) {
 const state = {reveal: Boolean(options.reveal)};
 if (hash !== location.hash || state.reveal !== Boolean(history.state?.reveal)) {
  history.pushState(state, '', hash);
 }
 void go(hash, options);
}

document.addEventListener('click', event => {
 const link = event.target.closest('a[href^="#"]');
 if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
 event.preventDefault();
 if (panel.contains(link)) {
  setConsole(false);
  select(link.hash);
 } else if (link.classList.contains('skip')) {
  (cabin.hasAttribute('data-details') ? roomBack : scroller).focus();
 } else if (targetFor(link.hash).index === current) {
  select(link.hash, {moveFocus: true});
 }
});

stopsLayer.addEventListener('click', event => {
 const stop = event.target.closest('[data-target]');
 if (!stop || cabin.dataset.travel || (suppressHotspotClick && event.detail)) return;
 select('#' + stop.dataset.target, {moveFocus: true, reveal: true});
});

roomBack.addEventListener('click', () => {
 setDetails(false);
 const floor = floors[current];
 if (location.hash !== floor.link.hash || history.state?.reveal) history.replaceState(null, '', floor.link.hash);
 updateLinks(floor.id);
 (detailTrigger || scroller).focus({preventScroll: true});
});

roomNav.addEventListener('click', event => {
 const button = event.target.closest('[data-room-step]');
 if (!button || button.getAttribute('aria-disabled') === 'true') return;
 moveToStop(stopIndex + Number(button.dataset.roomStep), true);
});

scroller.addEventListener('scroll', syncPanorama, {passive: true});
scroller.addEventListener('keydown', event => {
 if (event.target !== scroller || !['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
 event.preventDefault();
 const index = {Home: 0, End: 2, ArrowLeft: stopIndex - 1, ArrowRight: stopIndex + 1}[event.key];
 moveToStop(index, true);
});

room.addEventListener('wheel', event => {
 if (event.ctrlKey || panBlocked()) return;
 const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? scroller.clientWidth : 1;
 const delta = unit * (Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY);
 const position = Math.max(0, Math.min(maxPan(), scroller.scrollLeft + delta));
 if (position === scroller.scrollLeft) return;
 event.preventDefault();
 scroller.scrollLeft = position;
}, {passive: false});

enableStripScroll(scroller, {
 blocked: panBlocked,
 coast: distance => {
  if (!reducedMotion.matches) scroller.scrollBy({left: distance, behavior: 'smooth'});
 }
});

display.addEventListener('click', () => setConsole(!shell.dataset.console));
consoleClose.addEventListener('click', () => setConsole(false));
consoleBackdrop.addEventListener('click', () => setConsole(false));

document.addEventListener('keydown', event => {
 if (event.key !== 'Escape') return;
 if (shell.dataset.console) {
  setConsole(false);
  display.focus({preventScroll: true});
 } else if (cabin.hasAttribute('data-details')) {
  roomBack.click();
 }
});

let drag;
scroller.addEventListener('pointerdown', event => {
 suppressHotspotClick = false;
 if (event.pointerType !== 'mouse' || event.button !== 0 || panBlocked()) return;
 drag = {id: event.pointerId, start: event.clientX, left: scroller.scrollLeft};
});

scroller.addEventListener('pointermove', event => {
 if (drag?.id !== event.pointerId || panBlocked()) return;
 const distance = drag.start - event.clientX;
 if (!suppressHotspotClick) {
  if (Math.abs(distance) < 5) return;
  suppressHotspotClick = true;
  scroller.setPointerCapture(event.pointerId);
  scroller.dataset.dragging = '';
 }
 scroller.scrollLeft = drag.left + distance;
});

function stopDrag(event) {
 if (drag?.id !== event.pointerId) return;
 drag = undefined;
 delete scroller.dataset.dragging;
}

window.addEventListener('pointerup', stopDrag);
scroller.addEventListener('pointercancel', stopDrag);
scroller.addEventListener('lostpointercapture', stopDrag);

new ResizeObserver(() => {
 const width = scroller.clientWidth;
 const range = maxPan();
 if (!stops.length || !width || (width === panWidth && range === panRange)) return;
 const widthChanged = width !== panWidth;
 panWidth = width;
 panRange = range;
 if (widthChanged) scroller.scrollLeft = range * panProgress;
 syncPanorama();
}).observe(scroller);

panel.addEventListener('keydown', event => {
 const index = floors.findIndex(floor => floor.link === event.target);
 if (index === -1) return;
 const next = ({ArrowUp: index - 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: floors.length - 1})[event.key];
 if (next === undefined) return;
 event.preventDefault();
 floors[Math.max(0, Math.min(next, floors.length - 1))].link.focus();
});

travel.addEventListener('click', event => {
 const button = event.target.closest('[data-step]');
 if (!button) return;
 const next = floorAt(serviced[serviced.indexOf(floors[destination].level) + Number(button.dataset.step)]);
 if (next) {
  setConsole(false);
  select(next.link.hash);
 }
});

addEventListener('popstate', () => {
 void go(location.hash, {moveFocus: true, reveal: history.state?.reveal});
});
print.addEventListener('click', () => window.print());
for (const floor of floors) floor.link.title = floor.name;
print.hidden = false;
travel.hidden = false;
room.hidden = false;
root.dataset.lift = 'ready';
void go(location.hash, {animate: false, announce: false, reveal: history.state?.reveal});
