import { normalize, position } from './validation.ts'
import type { Rating, Tier } from './themes.ts'

export type Prepared = {match:string|null|undefined, previous?:number, plays?:number}

// Editorial starting points, not historical counts. The first list names likely
// reflex answers. The second contains familiar but less immediate examples.
const prompts:Record<string,string[]> = {
  femmes:['Marie Curie|Simone Veil|Édith Piaf|Marion Cotillard|Brigitte Bardot|Jeanne d’Arc|Coco Chanel|Simone de Beauvoir|Marine Le Pen|Catherine Deneuve|Mylène Farmer|Aya Nakamura|Sophie Marceau|Brigitte Macron|Vanessa Paradis|Laure Manaudou|Florence Foresti',
    'Marie-Antoinette|George Sand|Louane|Carla Bruni|Audrey Tautou|Zaz|Léna Situations|Olympe de Gouges|Françoise Hardy|Joséphine Baker|Adèle Exarchopoulos|Anne Hidalgo|Ségolène Royal|Dalida|Hélène Ségara'],
  hommes:['Emmanuel Macron|Charles de Gaulle|Victor Hugo|Napoléon Bonaparte|Kylian Mbappé|Zinédine Zidane|Johnny Hallyday|Omar Sy|Louis XIV|Nicolas Sarkozy|Jacques Chirac|François Hollande|Squeezie|Jean Dujardin|Louis de Funès|Molière'],
  cinema:['Tom Cruise|Brad Pitt|Leonardo DiCaprio|Angelina Jolie|Will Smith|Johnny Depp|Tom Hanks|Emma Watson|Omar Sy|Jean Dujardin|Marion Cotillard|Ryan Gosling|Robert De Niro|Dwayne Johnson|Morgan Freeman|Julia Roberts|Louis de Funès|Keanu Reeves'],
  chanson:['Taylor Swift|Justin Bieber|Beyoncé|Lady Gaga|Rihanna|Madonna|Michael Jackson|Adele|Johnny Hallyday|Édith Piaf|Céline Dion|Stromae|Jul|Ed Sheeran|Mylène Farmer|Jean-Jacques Goldman|Gims|Aya Nakamura|Eminem'],
  foot:['Lionel Messi|Cristiano Ronaldo|Ronaldo|Kylian Mbappé|Zinédine Zidane|Neymar|Pelé|Diego Maradona|Antoine Griezmann|Olivier Giroud|Karim Benzema|Ronaldinho|Erling Haaland|Thierry Henry|Didier Deschamps|Paul Pogba'],
  livres:['Victor Hugo|Molière|Émile Zola|Jules Verne|Jean de La Fontaine|J. K. Rowling|Charles Baudelaire|Albert Camus|Voltaire|William Shakespeare|Stephen King|Marcel Proust|Gustave Flaubert|Guy de Maupassant|Arthur Rimbaud|Alexandre Dumas'],
  pays:['France|Espagne|Italie|Allemagne|Belgique|Portugal|États-Unis|Chine|Japon|Royaume-Uni|Canada|Suisse|Brésil|Russie|Maroc',
    'Algérie|Tunisie|Égypte|Mexique|Norvège|Irlande|Grèce|Australie|Argentine|Pologne|Inde|Pays-Bas|Suède|Danemark|Corée du Sud|Turquie|Afrique du Sud|Ukraine|Luxembourg|Autriche|Finlande'],
  europe:['France|Espagne|Italie|Allemagne|Belgique|Portugal|Royaume-Uni|Suisse|Pays-Bas|Grèce|Luxembourg|Pologne','Autriche|Suède|Norvège|Danemark|Finlande|Irlande|Russie|Ukraine|Hongrie|Croatie|Monaco|Roumanie|Turquie'],
  afrique:['Maroc|Algérie|Tunisie|Égypte|Afrique du Sud|Sénégal|Mali|Cameroun|Côte d’Ivoire|Madagascar|Nigeria|Kenya','Ghana|Togo|Éthiopie|Tchad|Niger|Soudan|République du Congo|République démocratique du Congo|Burkina Faso|Gabon|Libye|Tanzanie'],
  capitales:['Paris|Londres|Rome|Madrid|Berlin|Lisbonne|Bruxelles|Tokyo|Washington|Pékin|Moscou|Amsterdam','Athènes|Vienne|Dublin|Ottawa|Copenhague|Oslo|Stockholm|Berne|Rabat|Alger|Le Caire|Tunis|Varsovie|Canberra|Prague|Séoul'],
  regions:['Bretagne|Normandie|Île-de-France|Occitanie|Grand Est|Hauts-de-France|Nouvelle-Aquitaine|Provence-Alpes-Côte d’Azur|Auvergne-Rhône-Alpes|Corse|Pays de la Loire','Centre-Val de Loire|Bourgogne-Franche-Comté|La Réunion|Guadeloupe|Martinique'],
  departements:['Paris|Nord|Rhône|Bouches-du-Rhône|Gironde|Seine-Saint-Denis|Hauts-de-Seine|Loire-Atlantique|Pas-de-Calais|Haute-Garonne|Var|Alpes-Maritimes','Yvelines|Essonne|Val-de-Marne|Val-d’Oise|Seine-et-Marne|Seine-Maritime|Isère|Savoie|Haute-Savoie|Ain|Finistère|Morbihan|Hérault|Loire|Vendée|Ille-et-Vilaine|Calvados|Bas-Rhin|Haut-Rhin'],
  fruits:['Pomme|Poire|Banane|Orange|Fraise|Pêche|Raisin|Cerise|Kiwi|Framboise|Citron|Ananas|Mangue|Pastèque|Melon|Abricot','Mandarine|Clémentine|Prune|Mûre|Myrtille|Pamplemousse|Groseille|Grenade|Cassis|Figue|Noix de coco|Litchi|Fruit de la passion|Tomate|Avocat|Nectarine|Papaye|Mirabelle|Citron vert'],
  legumes:['Carotte|Tomate|Pomme de terre|Courgette|Poireau|Salade|Concombre|Haricot vert|Aubergine|Oignon|Poivron|Brocoli|Chou|Petit pois|Radis','Ail|Épinard|Navet|Chou-fleur|Artichaut|Asperge|Betterave|Laitue|Endive|Maïs|Champignon|Citrouille|Potiron|Courge|Céleri|Lentille|Échalote|Patate douce'],
  mammiferes:['Chat|Chien|Lion|Tigre|Ours|Éléphant|Cheval|Vache|Cochon|Dauphin|Baleine|Homme|Singe|Girafe|Lapin|Loup','Rat|Souris|Chèvre|Mouton|Hamster|Renard|Zèbre|Panda|Gorille|Léopard|Biche|Cerf|Hippopotame|Âne|Chauve-souris|Kangourou|Koala|Rhinocéros|Guépard'],
  oiseaux:['Pigeon|Aigle|Moineau|Corbeau|Mouette|Merle|Perroquet|Poule|Canard|Chouette|Hibou|Hirondelle|Pie|Cygne|Mésange','Rouge-gorge|Oie|Colombe|Faucon|Goéland|Cigogne|Canari|Flamant rose|Pingouin|Manchot|Autruche|Perruche|Paon|Coq|Martin-pêcheur|Colibri|Pinson'],
  arbres:['Chêne|Sapin|Pin|Pommier|Cerisier|Bouleau|Érable|Hêtre|Platane|Peuplier|Poirier|Marronnier|Olivier|Saule','Frêne|Tilleul|Saule pleureur|Noyer|Figuier|Châtaignier|Cèdre|Orme|Cyprès|Palmier|Citronnier|Oranger|Abricotier|Acacia|Épicéa|Baobab|Prunier|Noisetier'],
  elements:['Hydrogène|Hélium|Oxygène|Fer|Or|Argent|Carbone|Cuivre|Azote|Uranium|Aluminium|Plomb|Zinc|Calcium|Sodium','Mercure|Nickel|Chlore|Fluor|Néon|Potassium|Magnésium|Lithium|Soufre|Silicium|Platine|Bore|Iode|Phosphore|Radium|Plutonium|Étain'],
  couleurs:['Bleu|Rouge|Vert|Jaune|Orange|Violet|Rose|Blanc|Gris|Noir|Marron','Beige|Bordeaux|Turquoise|Cyan|Magenta|Pourpre|Indigo|Brun|Kaki|Mauve|Bleu ciel|Bleu marine|Argent|Or|Fuchsia|Bleu clair|Vert clair'],
  metiers:['Médecin|Boulanger|Infirmier|Professeur|Pompier|Policier|Avocat|Plombier|Électricien|Maçon|Coiffeur|Boucher|Cuisinier|Facteur|Agriculteur','Vendeur|Juge|Pâtissier|Serveur|Dentiste|Architecte|Vétérinaire|Comptable|Ingénieur|Chauffeur|Secrétaire|Développeur|Informaticien|Pilote|Mécanicien|Gendarme|Jardinier|Menuisier|Caissier|Acteur|Chanteur'],
  vetements:['T-shirt|Jean|Pantalon|Pull|Veste|Robe|Jupe|Short|Chaussette|Chemise|Manteau|Chaussure|Slip|Culotte|Sweat','Blouson|Gilet|Botte|Boxer|Caleçon|Débardeur|Casquette|Bonnet|Écharpe|Gant|Soutien-gorge|Pyjama|Jogging|Polo|Basket|Costume|Chapeau|Maillot de bain'],
  voitures:['Renault|Peugeot|Citroën|BMW|Mercedes-Benz|Audi|Volkswagen|Ferrari|Porsche|Toyota|Ford|Fiat|Lamborghini|Tesla|Dacia','Honda|Volvo|Nissan|Seat|Škoda|Hyundai|Kia|Opel|Bugatti|Alfa Romeo|Bentley|Rolls-Royce|Jeep|Aston Martin|Jaguar|Mazda|Suzuki|Mini|Alpine|Chevrolet'],
  fromages:['Camembert|Brie|Roquefort|Comté|Emmental|Gruyère|Chèvre|Mozzarella|Parmesan|Reblochon|Raclette|Gouda|Cheddar','Morbier|Munster|Cantal|Beaufort|Tomme|Bleu|Boursin|Saint-Nectaire|Mimolette|Feta|Kiri|Babybel|La Vache qui rit|Maroilles|Burrata|Ricotta|Gorgonzola'],
  sports:['Football|Basket-ball|Tennis|Rugby|Handball|Natation|Volley-ball|Cyclisme|Judo|Boxe|Athlétisme|Golf|Badminton|Ski|Tennis de table','Équitation|Escalade|Karaté|Gymnastique|Baseball|Hockey|Danse|Surf|Course à pied|Pétanque|Plongée|Musculation|Escrime|Patinage|Padel|Tir à l’arc|Marathon'],
  instruments:['Piano|Guitare|Violon|Batterie|Flûte|Trompette|Saxophone|Harpe|Violoncelle|Basse|Tambour|Clarinette|Accordéon','Triangle|Contrebasse|Harmonica|Trombone|Cymbale|Tuba|Guitare électrique|Xylophone|Flûte traversière|Hautbois|Tambourin|Orgue|Ukulélé|Maracas|Djembé|Synthétiseur'],
  jeux:['Monopoly|Scrabble|Cluedo|Uno|Trivial Pursuit|La Bonne Paye|Risk|Puissance 4|Échecs|Dames|Les Loups-Garous de Thiercelieux|Jeu de l’oie|Petits chevaux','Catan|Les Aventuriers du rail|Bataille navale|Poker|Belote|Tarot|Jungle Speed|Skyjo|Dobble|Mille Bornes|Codenames|Time’s Up|Dixit|Qui est-ce|Rami|Jenga|Bataille|Pictionary|Dominos'],
  pates:['Spaghetti|Penne|Fusilli|Coquillettes|Tagliatelles|Farfalle|Macaroni|Ravioli|Tortellini|Lasagnes|Cannelloni|Linguine','Rigatoni|Vermicelles|Gnocchi|Conchiglie|Torsades|Pappardelle|Penne rigate|Fettuccine|Capellini|Orecchiette|Coudes|Pâtes alphabet']
}
const familiar:Record<string,string>={
  cinema:'Daniel Radcliffe|Jennifer Aniston|Robert Downey Jr.|Chris Evans|Tom Holland|Jenna Ortega|Timothée Chalamet|Cillian Murphy|Millie Bobby Brown|Pedro Pascal|Louis de Funès|Alain Chabat|Dany Boon|Philippe Lacheau|Christian Clavier|Pierre Niney|Audrey Tautou|François Civil|Gérard Depardieu|Jean-Paul Belmondo|Alain Delon|Bourvil',
  femmes:'Sophie Davant|Mimie Mathy|Michèle Laroque|Valérie Pécresse|Marion Maréchal|Élisabeth Borne|Nabilla Benattia|Audrey Fleurot|Françoise Sagan|Christine Lagarde|Virginie Efira',
  chanson:'Gazo|SCH|Nekfeu|Ninho|Booba|Angèle|Damso|Lana Del Rey|Sabrina Carpenter|Pierre Garnier|Francis Cabrel|Olivia Rodrigo|Nicki Minaj|50 Cent|Jacques Brel|Clara Luciani|Louane|Julien Doré|Ariana Grande|Drake',
  foot:'Kylian Mbappé|Paul Pogba|Marcus Thuram|Robert Lewandowski|Jude Bellingham|Lamine Yamal|Marquinhos|Antoine Griezmann|Désiré Doué|Ousmane Dembélé|Luka Modrić|Achraf Hakimi|Didier Drogba|Zlatan Ibrahimović|Sadio Mané|David Beckham|Sergio Ramos|Rayan Cherki|Xavi|Vinícius Júnior',
  livres:'Agatha Christie|J. R. R. Tolkien|Stephen King|Guillaume Musso|Marc Levy|Marguerite Duras|George Sand|Annie Ernaux|Jules Verne',
  hommes:'Antoine Dupont|Victor Wembanyama|Philippe Lacheau|Gérald Darmanin|François Bayrou|Nagui|Jamy Gourmaud|Amixem|Inoxtag|Tibo InShape|Cyril Lignac|Franck Dubosc',
  jeux:'Loto|Huit américain|Coinche|Morpion|Pouilleux|Codenames|Skyjo|Azul|Jungle Speed|7 Wonders|Time’s Up|Top Ten',
  sports:'Pilates|Fitness|Zumba|Step|Musculation|Course à pied|Haltérophilie|Saut en longueur',
  metiers:'Cardiologue|Psychologue|Journaliste|Serveur|Youtubeur|Aide-soignant|Vendeur|Commercial|Professeur des écoles|Secrétaire|Banquier|Peintre|Chauffeur de taxi|Pâtissier|Sage-femme|Auteur|Musicien|Graphiste|Chanteur',
  couleurs:'Bleu pâle|Bleu vif|Jaune foncé|Rouge foncé|Vert foncé|Rose clair|Rose foncé|Violet foncé|Orange clair',
  vetements:'Pull à capuche|Maillot de foot|Blazer|Bermuda|Lunettes de soleil|Pantalon de jogging|Gilet jaune|Sweat zippé',
  fromages:'Chavroux|Leerdammer|Tartare|La Chaussée aux Moines|Président|Brie de Meaux|Saint Môret|Kiri|Boursin',
  fruits:'Pomme verte|Pomme rouge|Pomme Golden|Pêche plate|Pêche blanche|Pêche jaune|Fruit du dragon|Noix|Noisette|Amande|Goyave|Rhubarbe'
}
const seeds=new Map<string,Tier>()
for(const [topic,group] of Object.entries(familiar)){
  for(const name of group.split('|'))seeds.set(topic+':'+normalize(name),1)
}
for(const [topic,groups] of Object.entries(prompts))groups.forEach((g,i)=>{
  for(const name of g.split('|'))seeds.set(topic+':'+normalize(name),i===0?0:1)
})
const people:Record<string,number>={femmes:185,hommes:73,cinema:107,chanson:104,foot:86,livres:73}

export function estimate(topic:string,answer:string):Tier{
  const seed=seeds.get(topic+':'+normalize(answer))
  if(seed!==undefined)return seed
  const {rank,original}=position(topic,answer)
  if(topic==='villes')return rank<18?0:rank<95?1:rank<600?2:3
  if(people[topic])return rank<people[topic]?1:original?2:3
  if(!original&&['couleurs','metiers','vetements','sports','jeux','fromages'].includes(topic)&&answer.length<=13)return 2
  if(!original||/^(Ramboutan|Yuzu|Jacque|Durian|Mangoustan|Quokka|Échidné|Desman|Didgeridoo|Oganesson|Flérovium|Tennesse|Astate|Ngerulmud|Palikir|Kiribati|Tuvalu|Vanuatu|Liechtenstein|Eswatini|Fregola|Glouton|Açaï|Cédrat|Jujube|Gombo|Quetsche|Bistre|Salsifis|Panais|Rutabaga|Ocelot)$/.test(answer))return 3
  return 2
}

// Shrink small samples toward the editorial prior. The 10 virtual plays never
// appear in the public counter. After 100 real plays their weight is under 10%.
export function rate(topic:string,answer:string,previous=0,plays=0):Rating{
  const prior=[.55,.24,.09,.02][estimate(topic,answer)]
  const share=(previous+prior*10)/(plays+10)
  const tier=share>=.35?0:share>=.15?1:share>=.05?2:3
  return {answer,tier,previous}
}
