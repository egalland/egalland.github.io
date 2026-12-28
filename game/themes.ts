import type {Signal} from './show.ts'

export const groups = ['Célébrités', 'Géographie', 'Nature', 'Au quotidien', 'Loisirs'] as const
const definitions = [
  ['femmes','Femmes françaises',0,'Personnalités françaises, actuelles ou historiques'],
  ['hommes','Hommes français',0,'Personnalités françaises, actuelles ou historiques'],
  ['cinema','Acteurs et actrices',0,'Cinéma et séries du monde entier'],
  ['chanson','Chanteurs et chanteuses',0,'Artistes en solo ou membres de groupes'],
  ['foot','Joueurs et joueuses de foot',0,'Footballeurs et footballeuses, toutes époques'],
  ['livres','Écrivains et écrivaines',0,'Auteurs et autrices de tous pays'],
  ['pays','Pays du monde',1,'Noms des pays en français'],
  ['capitales','Capitales du monde',1,'Capitales nationales en français'],
  ['villes','Communes françaises',1,'Villes et villages de France'],
  ['europe','Pays d’Europe',1,'Pays entièrement ou en partie européens'],
  ['afrique','Pays d’Afrique',1,'Pays du continent africain'],
  ['regions','Régions de France',1,'Les 18 régions actuelles, outre-mer inclus'],
  ['departements','Départements français',1,'Le nom du département, sans son numéro'],
  ['fruits','Fruits',2,'Fruits courants et exotiques'],
  ['legumes','Légumes',2,'Au sens culinaire, légumineuses comprises'],
  ['mammiferes','Mammifères',2,'Sur terre, dans l’eau ou dans les airs'],
  ['oiseaux','Oiseaux',2,'Oiseaux domestiques ou sauvages'],
  ['arbres','Arbres',2,'Noms courants des arbres'],
  ['elements','Éléments chimiques',2,'Le nom ou le symbole du tableau périodique'],
  ['couleurs','Couleurs',3,'Les couleurs et leurs nuances'],
  ['metiers','Métiers',3,'Professions au masculin ou au féminin'],
  ['vetements','Vêtements',3,'Vêtements, chaussures et accessoires'],
  ['voitures','Marques de voitures',3,'Constructeurs automobiles du monde entier'],
  ['fromages','Fromages',3,'Fromages de tous pays'],
  ['sports','Sports',4,'Sports individuels et collectifs'],
  ['instruments','Instruments de musique',4,'Instruments à cordes, à vent et percussions'],
  ['jeux','Jeux de société',4,'Jeux de plateau, de cartes et d’ambiance'],
  ['pates','Formes de pâtes',4,'Variétés de pâtes italiennes'],
] as const
export const themes = definitions.map(([id,label,group,hint])=>({id,label,group,hint}))
export const theme = (id:string)=>themes.find(t=>t.id===id)
export const randomLabel = 'Thème au hasard'
export const GOAL = 10
export const MAX = 8
export const rarities = ['Courante','Peu courante','Rare','Très rare'] as const
export type Tier = 0|1|2|3
export type Rating = {answer:string, tier:Tier, previous:number, total?:number}
export const valueOf = (rating?:Rating) => 10+(rating?.tier??0)
// Even 10 common answers by the winner beat 10 very rare answers in second place.
export const bonus = (rank:number) => !rank?0:rank===1?50:Math.max(0,19-2*rank)
export type Totals = { rounds:number, wins:number, score:number, rarityPoints?:number, valid:number, attempts:number, ms:number, best:number, finished:number }
export const emptyTotals = ():Totals=>({ rounds:0,wins:0,score:0,rarityPoints:0,valid:0,attempts:0,ms:0,best:0,finished:0 })
export type Status = 'waiting'|'playing'|'done'|'gaveup'|'passed'|'left'
export type Participant = {
  id:string, name:string, avatar:number, status:Status, rank:number, count:number, answers:string[], attempts:number,
  elapsed:number, vote:boolean, connected:boolean, total: Totals, points:number, speed:number, signal?:Signal, trail?:Signal[]
}
export type RoomMode = 'private'|'open'|'solo'
export type View = {
  mode:RoomMode,
  code:string, version:number, me:string, host:string, phase:'lobby'|'playing'|'results',
  selection:string, topic:string, round:number, start:number, stop:number, players:Participant[],
  votes:number, needed:number, samples:string[], passed:boolean, taken:number[], ratings:Rating[]
}
export type Action = 'create'|'join'|'poll'|'choose'|'start'|'answer'|'quit'|'vote'|'leave'|'character'
export type OpenRoom = {
  code:string, name:string, avatar:number, count:number, phase:View['phase'], topic:string
}
export type Feedback = { kind:'ok'|'wrong'|'twice'|'ambiguous', message:string }
export type Reply = { token?:string, room?:View, rooms?:OpenRoom[], feedback?:Feedback, now:number, error?:string, gone?:boolean, taken?:number[] }
