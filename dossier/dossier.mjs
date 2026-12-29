import {motion as preference} from '/portfolio-assets/motion.mjs?v=nav2';
import {themeSwitch} from '/portfolio-assets/theme-switch.mjs?v=games1';

const root = document.documentElement;
const cabin = document.querySelector('.lift-opening');
const shell = document.querySelector('.lift');
const room = document.querySelector('.lift-room');
const shaftTrack = cabin.querySelector('.shaft-track');
const roomView = room.querySelector('.room-view');
const scenery = roomView.querySelector('.room-scenery');
const panControls = room.querySelector('.room-pan');
const panLeft = panControls.querySelector('.room-pan-left');
const panRight = panControls.querySelector('.room-pan-right');
const stopTemplate = document.querySelector('#room-stop-template');
const detailBar = document.querySelector('.lift-details-bar');
const roomBack = detailBar.querySelector('.room-back');
const viewport = document.querySelector('.lift-viewport');
const main = viewport.querySelector('.lift-content');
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
const label = document.querySelector('.floor-label');
const announcement = document.querySelector('.lift-announcement');
const controls = document.querySelector('.lift-controls');
const down = controls.querySelector('[data-step="-1"]');
const up = controls.querySelector('[data-step="1"]');
const print = document.querySelector('#print-cv');
const trigger = document.querySelector('#tour-trigger');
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
let detailTrigger;
let objectZoom;
let drag;
let suppressClick = false;
let wheelGesture;
const maxPan = () => Math.max(0, roomView.scrollWidth - roomView.clientWidth);
const floorAt = level => floors.find(floor => floor.level === level);
const displayLevel = level => floorAt(level)?.number ?? String(level);
const roomBlocked = () => Boolean(cabin.dataset.travel || shell.dataset.console || objectZoom);

const arrivalObjects = {
 home: 'profile',
 parcours: 'experience-1',
 competences: 'skill-3',
 work: 'kikalmo',
 atelier: 'livre',
 about: 'practice-1',
 contact: 'contact-intro'
};

function floorPanOffset(floor, target) {
 const objects = roomStops[floor.id];
 const anchor = objects.find(([id]) => id === target?.id)
  || objects.find(([id]) => id === arrivalObjects[floor.id]);
 const x = anchor?.[2] ?? 50;
 return Math.max(0, Math.min(maxPan(), Math.round(scenery.clientWidth * x / 100 - roomView.clientWidth / 2)));
}

function renderStops(floor, target) {
 detailTrigger = undefined;
 stops = roomStops[floor.id].map(([id, name, x, y, width, height]) => {
  const stop = stopTemplate.content.firstElementChild.cloneNode(true);
  stop.dataset.target = id;
  stop.setAttribute('aria-label', name);
  const count = document.getElementById(stop.dataset.target)?.querySelectorAll('.related-piece').length;
  if (count) stop.setAttribute('aria-label', name + ' et ' + count + ' projets associés');
  stop.querySelector('.room-hotspot-label').textContent = name.split(' · ')[1] + (count ? '  +' + count : '');
  stop.style.left = x + '%';
  stop.style.top = y + '%';
  stop.style.width = width + '%';
  stop.style.height = height + '%';
  return stop;
 });
 scenery.replaceChildren(...stops);
 roomView.scrollLeft = floorPanOffset(floor, target);
 centre = maxPan() ? (roomView.scrollLeft + roomView.clientWidth / 2) / scenery.clientWidth : undefined;
 updatePanHint();
}

function updatePanHint() {
 const range = maxPan();
 const left = Math.max(0, Math.min(range, roomView.scrollLeft));
 panControls.hidden = range <= 1;
 panLeft.disabled = left <= 1;
 panRight.disabled = left >= range - 1;
 panControls.style.setProperty('--pan-progress', (range ? 100 * left / range : 0) + '%');
}

// Les flèches cadrent l’objet voisin, quel que soit le format du téléphone.
function explore(direction) {
 if (roomBlocked()) return;
 const currentX = roomView.scrollLeft;
 const offsets = stops.map(stop => floorPanOffset(floors[current], {id: stop.dataset.target}));
 const candidates = offsets.filter(x => (x - currentX) * direction > 2);
 const left = direction > 0 ? Math.min(maxPan(), ...candidates) : Math.max(0, ...candidates);
 roomView.scrollTo({left, behavior: preference.paused ? 'instant' : 'smooth'});
}

function stopZoom() {
 if (!objectZoom) return;
 objectZoom.animation.cancel();
 delete roomView.dataset.zoom;
 objectZoom = undefined;
}

async function openStop(stop) {
 if (roomBlocked()) return;
 if (!preference.paused) {
  const backgroundPosition = stop.style.left + ' ' + stop.style.top;
  roomView.dataset.zoom = '';
  const animation = scenery.animate([
   {backgroundSize: '100% 100%', backgroundPosition, filter: 'none'},
   {backgroundSize: '140% 140%', backgroundPosition, filter: 'contrast(1.18) saturate(.72)', offset: .62},
   {backgroundSize: '162% 162%', backgroundPosition, filter: 'contrast(1.28) saturate(.6)'}
  ], {duration: 900, easing: 'steps(8, end)', fill: 'forwards'});
  objectZoom = {animation, stop};
  await animation.finished.catch(() => {});
  if (objectZoom?.animation !== animation) return;
  stopZoom();
 }
 select('#' + stop.dataset.target, {moveFocus: true, reveal: true});
}

function targetFor(hash) {
 let id = hash.slice(1);
 try { id = decodeURIComponent(id); } catch {}
 id = ({chrome: 'home', 'market-interface': 'market-plus', 'kikalmo-personnage': 'kikalmo', 'kikalmo-interface': 'kikalmo', 'maison-reseaux': 'tableau', renovation: 'maison', 'bodyos-tendance': 'bodyos'})[id] || id;
 const node = document.getElementById(id);
 const piece = node?.closest('.related-piece');
 const target = piece?.closest('.reel-entry') || node;
 const section = target?.closest('.dossier-section');
 const index = floors.findIndex(floor => floor.section === section);
 return index >= 0 ? {index, target, piece} : {index: entrance, target: floors[entrance].section};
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

let opener = display;
function setConsole(open, source = display) {
 if (open) {
  opener = source;
  stopZoom();
  shell.dataset.console = 'expanded';
  (panel.querySelector('[aria-current]') || display).focus({preventScroll: true});
 } else {
  delete shell.dataset.console;
  if (panel.contains(document.activeElement) ||
      consoleClose === document.activeElement || consoleBackdrop === document.activeElement) {
   opener.focus({preventScroll: true});
  }
 }
 display.setAttribute('aria-expanded', String(open));
 trigger.setAttribute('aria-expanded', String(open));
 display.setAttribute('aria-label', open ? 'Fermer le plan de la tour' : 'Ouvrir le plan de la tour');
 display.title = open ? 'Revenir à la cabine' : 'Ouvrir le plan de la tour';
 consoleClose.hidden = !open;
 consoleBackdrop.hidden = !open;
 cabin.inert = open;
}

function showFloor({index, target, piece}, {moveFocus, announce, reveal}) {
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
 const levelIndex = serviced.indexOf(floor.level);
 down.setAttribute('aria-disabled', String(levelIndex === 0));
 up.setAttribute('aria-disabled', String(levelIndex === serviced.length - 1));
 direction.textContent = 'Plan';
 label.textContent = (floor.level === 0 ? 'Rez-de-chaussée' : 'Étage ' + floor.number) + ' · ' + floor.roomName;
 if (newRoom) renderStops(floor, target);
 const details = reveal || target !== floor.section;
 if (details) detailTrigger = stops.find(stop => stop.dataset.target === target.id);
 const separate = details && showObject(floor, target);
 setDetails(details);
 viewport.scrollTop = 0;
 if (details && !separate && target !== floor.section && !target.matches('.reel-entry')) {
  viewport.scrollTop = target.getBoundingClientRect().top - viewport.getBoundingClientRect().top;
 }
 if (piece) viewport.scrollTop = piece.getBoundingClientRect().top - viewport.getBoundingClientRect().top - 16;
 updateLinks(piece?.id || (details && target.matches('.reel-entry') ? target.id : floor.id));
 if (moveFocus) {
  if (details) focusContent(separate ? objectDetail : piece || target);
  else roomView.focus({preventScroll: true});
 }
 if (announce) announcement.textContent = floor.roomName + ' · ' + (floor.level === 0 ? 'Rez-de-chaussée' : 'Niveau ' + floor.number);
}

function prepareShaft(from, targetFloor, target, step) {
 const route = [];
 const images = [];
 // The section beyond the destination remains visible during the brief overshoot.
 for (let level = from; level !== targetFloor.level + 2 * step; level += step) {
  const scene = document.createElement('div');
  scene.className = 'shaft-floor';
  scene.style.top = (from - level) * 100 + '%';
  const floor = floorAt(level);
  if (floor) {
   const offset = floor === floors[current] ? roomView.scrollLeft
    : floorPanOffset(floor, floor === targetFloor ? target : null);
   scene.style.setProperty('--pan-offset', -offset + 'px');
  }
  scene.toggleAttribute('data-service', !floor);
  scene.toggleAttribute('data-intermediate', level !== from && (targetFloor.level - level) * step > 0);
  const asset = new URL('scenes/' + (floor ? floor.id + '-panorama' : 'shaft') + '.webp', import.meta.url);
  scene.style.backgroundImage = 'url("' + asset.href + '")';
  const image = new Image();
  image.src = asset.href;
  images.push(image.decode().catch(() => {}));
  route.push(scene);
 }
 shaftTrack.replaceChildren(...route);
 return Promise.race([Promise.all(images), wait(650)]);
}

async function go(hash, {animate = true, moveFocus = false, announce = true, reveal = false} = {}) {
 stopZoom();
 const target = targetFor(hash);
 destination = target.index;
 const floor = floors[destination];
 const ticket = ++trip;
 const options = {moveFocus, announce, reveal};
 const from = passingLevel;
 const distance = Math.abs(floor.level - from);
 shaftMotion?.cancel();
 shaftMotion = undefined;
 if (!distance || !animate || preference.paused) {
  showFloor(target, options);
  return;
 }
 const step = Math.sign(floor.level - from);
 const viewsReady = prepareShaft(from, floor, target.target, step);
 setDetails(false);
 room.inert = true;
 if (cabin.dataset.doors !== 'closed') closedAt = performance.now() + doorTime;
 cabin.dataset.doors = 'closed';
 cabin.dataset.travel = step > 0 ? 'up' : 'down';
 down.setAttribute('aria-disabled', 'true');
 up.setAttribute('aria-disabled', 'true');
 direction.textContent = step > 0 ? '↑' : '↓';
 const remaining = closedAt - performance.now();
 await Promise.all([viewsReady, remaining > 0 ? wait(remaining) : undefined]);
 if (ticket !== trip) return;
 cabin.dataset.shaft = '';
 const arrivalOffset = step * distance * 100 + '%';
 const motion = shaftTrack.animate(
  [{transform: 'translateY(0)'}, {transform: 'translateY(' + arrivalOffset + ')'}],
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
 const descending = step < 0;
 const overshoot = descending ? Math.min(22, 4 + 3 * distance) : Math.min(11, 2 + 1.4 * distance);
 const resting = 'translateY(' + arrivalOffset + ')';
 const settling = shaftTrack.animate([
  {transform: resting, easing: 'cubic-bezier(.15,.55,.42,1)'},
  {transform: resting + ' translateY(' + step * overshoot + 'px)', offset: .36, easing: 'ease-out'},
  {transform: resting + ' translateY(' + (-step * overshoot * .22) + 'px)', offset: .74, easing: 'ease-out'},
  {transform: resting}
 ], {duration: Math.min(380, 210 + 25 * distance + (descending ? 35 : 0)), fill: 'both'});
 shaftMotion = settling;
 motion.cancel();
 await settling.finished.catch(() => {});
 if (ticket !== trip) return;
 showFloor(target, options);
 settling.cancel();
 shaftMotion = undefined;
}

function select(hash, options = {}) {
 const state = {reveal: Boolean(options.reveal)};
 if (hash !== location.hash || state.reveal !== Boolean(history.state?.reveal)) {
  history.pushState(state, '', hash);
 }
 void go(hash, options);
}

addEventListener('findproject', event => {
 event.preventDefault();
 if (shell.dataset.console) setConsole(false);
 select('#' + event.detail, {reveal: true, moveFocus: true});
});

function stepFloor(step, moveFocus = false) {
 const index = serviced.indexOf(floors[destination].level);
 const next = floorAt(serviced[index + step]);
 if (!next) return;
 if (shell.dataset.console) setConsole(false);
 select(next.link.hash, {moveFocus});
}

document.addEventListener('click', event => {
 const link = event.target.closest('a[href^="#"]');
 if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
 event.preventDefault();
 if (panel.contains(link) || link.matches('.bar-brand,.lift-projects')) {
  setConsole(false);
  select(link.hash);
 } else if (link.classList.contains('skip')) {
  (cabin.hasAttribute('data-details') ? roomBack : roomView).focus();
 } else if (targetFor(link.hash).index === current) {
  select(link.hash, {moveFocus: true});
 }
});

roomView.addEventListener('click', event => {
 const stop = event.target.closest('.room-hotspot');
 if (stop && (!suppressClick || !event.detail)) void openStop(stop);
});

roomBack.addEventListener('click', () => {
 setDetails(false);
 const floor = floors[current];
 if (location.hash !== floor.link.hash || history.state?.reveal) history.replaceState(null, '', floor.link.hash);
 updateLinks(floor.id);
 (detailTrigger || roomView).focus({preventScroll: true});
});

display.addEventListener('click', () => setConsole(!shell.dataset.console));
trigger.addEventListener('click', () => setConsole(!shell.dataset.console, trigger));
preference.subscribe(paused=>{
 if(!paused)return;
 if(objectZoom){
  const stop=objectZoom.stop;
  stopZoom();
  select('#'+stop.dataset.target,{reveal:true});
 }else if(cabin.dataset.travel)void go(location.hash,{animate:false,reveal:history.state?.reveal});
});
consoleClose.addEventListener('click', () => setConsole(false));
consoleBackdrop.addEventListener('click', () => setConsole(false));

document.addEventListener('keydown', event => {
 if (event.key !== 'Escape') return;
 if (objectZoom) {
  const active = objectZoom.stop;
  stopZoom();
  active.focus({preventScroll: true});
 } else if (shell.dataset.console) {
  setConsole(false);
  opener.focus({preventScroll: true});
 } else if (cabin.hasAttribute('data-details')) {
  roomBack.click();
 }
});

panLeft.addEventListener('click', () => explore(-1));
panRight.addEventListener('click', () => explore(1));
let centre;
roomView.addEventListener('scroll', () => {
 if (maxPan()) centre = (roomView.scrollLeft + roomView.clientWidth / 2) / scenery.clientWidth;
 updatePanHint();
}, {passive: true});
new ResizeObserver(() => {
 if (centre !== undefined && maxPan()) roomView.scrollLeft = centre * scenery.clientWidth - roomView.clientWidth / 2;
 updatePanHint();
}).observe(roomView);

roomView.addEventListener('pointerdown', event => {
 if (!event.isPrimary || event.button !== 0 || roomBlocked()) return;
 suppressClick = false;
 drag = {id: event.pointerId, x: event.clientX, y: event.clientY, start: roomView.scrollLeft};
});

roomView.addEventListener('pointermove', event => {
 if (drag?.id !== event.pointerId || roomBlocked()) return;
 const dx = drag.x - event.clientX;
 const dy = drag.y - event.clientY;
 if (!drag.axis) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
  drag.axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
  if (event.pointerType !== 'mouse' && drag.axis === 'x') {
   drag = undefined;
   return; // Horizontal touch scrolling stays native.
  }
  suppressClick = true;
  roomView.dataset.dragging = '';
  roomView.setPointerCapture(event.pointerId);
 }
 if (drag.axis === 'x') roomView.scrollLeft = drag.start + dx;
});

function endDrag(event) {
 if (drag?.id !== event.pointerId) return;
 const vertical = drag.axis === 'y' && event.pointerType !== 'mouse';
 const dy = drag.y - event.clientY;
 drag = undefined;
 delete roomView.dataset.dragging;
 if (event.type === 'pointerup' && vertical && Math.abs(dy) >= 55 && !roomBlocked()) {
  stepFloor(Math.sign(dy));
 }
}

window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
roomView.addEventListener('lostpointercapture', event => {
 // Touch capture moves from the original hotspot or scenery to the viewport.
 if (event.target === roomView) endDrag(event);
});

roomView.addEventListener('wheel', event => {
 if (event.ctrlKey || event.shiftKey) return;
 const now = event.timeStamp;
 if (!wheelGesture || now - wheelGesture.time > 200) {
  const horizontal = Math.abs(event.deltaX) >= Math.abs(event.deltaY);
  wheelGesture = {horizontal, time: now, distance: 0, triggered: false};
 }
 wheelGesture.time = now;
 if (wheelGesture.horizontal) return;
 event.preventDefault();
 if (roomBlocked() || wheelGesture.triggered) return;
 const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? roomView.clientHeight : 1;
 wheelGesture.distance += event.deltaY * unit;
 if (Math.abs(wheelGesture.distance) >= 46) {
  wheelGesture.triggered = true;
  stepFloor(-Math.sign(wheelGesture.distance));
 }
}, {passive: false});

roomView.addEventListener('keydown', event => {
 if (event.target !== roomView || roomBlocked()) return;
 const floorStep = {ArrowUp: 1, ArrowDown: -1}[event.key];
 if (floorStep) {
  event.preventDefault();
  if (!event.repeat) stepFloor(floorStep, true);
  return;
 }
 if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
  event.preventDefault();
  explore(event.key === 'ArrowRight' ? 1 : -1);
  return;
 }
 const left = {Home: 0, End: roomView.scrollWidth}[event.key];
 if (left === undefined) return;
 event.preventDefault();
 roomView.scrollTo({left, behavior: preference.paused ? 'instant' : 'smooth'});
});

panel.addEventListener('keydown', event => {
 const index = floors.findIndex(floor => floor.link === event.target);
 if (index === -1) return;
 const next = ({ArrowUp: index - 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: floors.length - 1})[event.key];
 if (next === undefined) return;
 event.preventDefault();
 floors[Math.max(0, Math.min(next, floors.length - 1))].link.focus();
});

controls.addEventListener('click', event => {
 const button = event.target.closest('[data-step]');
 if (!button || button.getAttribute('aria-disabled') === 'true') return;
 stepFloor(Number(button.dataset.step));
});

addEventListener('popstate', () => {
 void go(location.hash, {moveFocus: true, reveal: history.state?.reveal});
});
print.addEventListener('click', () => window.print());
for (const floor of floors) floor.link.title = floor.name;
// La fiche remplace la vue de l’étage, dont le titre de section est masqué.
for (const entry of main.querySelectorAll('.reel-entry')) {
 entry.querySelector('h3')?.setAttribute('aria-level', '2');
}
print.hidden = false;
controls.hidden = false;
room.hidden = false;
root.dataset.lift = 'ready';
void go(location.hash, {animate: false, announce: false, reveal: history.state?.reveal});
