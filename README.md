# Projets d’Emmanuel

Le [portfolio d’Emmanuel](https://egalland.github.io/) s’ouvre sur Curseur. Le sélecteur donne aussi accès à Points, [Chrome](https://egalland.github.io/?theme=chrome) et [Tour](https://egalland.github.io/?theme=dossier), le CV interactif présenté dans sept décors d’étage. Les sept boutons d’étage restent visibles, y compris pendant la lecture d’une fiche. Le rez-de-chaussée réunit le profil, l’accès aux projets et l’impression du CV. Les quatre vues partagent la sélection de projets et les liens. Le [calendrier Inktober 2026](https://egalland.github.io/inktober-2026/) donne accès aux applications, statistiques et dépôts sources.

## Les 38 projets dans les quatre parcours

[Voir les réalisations](https://egalland.github.io/#work). Curseur réunit les projets voisins dans la page. Points les fait défiler sous forme de tableaux. Chrome leur donne à chacun un maillon. Dans Tour, les projets associés apparaissent à la suite de la réalisation principale, au même étage.

Les quatre vues ont la même barre de navigation. **eg.** ramène à l’accueil, **Parcours** ouvre le sommaire de la vue et **[Games](https://egalland.github.io/games/)** donne accès à la salle d’arcade. La pause reste active en changeant de vue et au prochain chargement. Le réglage de réduction des animations du système reste prioritaire.

Ouvre **Parcours → Rechercher** ou utilise **Ctrl + K**, **⌘ + K** ou **/**. Saisis un nom ou un sujet, avec ou sans accents. La recherche reconnaît « STI3D », « strate3d », « 3D », « Games » et « Kickalmo ». Les résultats apparaissent dès la saisie. Les flèches haut et bas déplacent le focus, Entrée ouvre le projet et Échap ferme la recherche. Les liens directs, comme [STI3D](https://egalland.github.io/#strate-3d), permettent de changer de thème en gardant le projet courant. Les anciennes adresses par famille restent utilisables.

Les huit familles réunissent les [jeux](https://egalland.github.io/#kikalmo), les [outils tarifaires](https://egalland.github.io/#market-plus), les [automatisations](https://egalland.github.io/#fusion), la [maison et l’impression 3D](https://egalland.github.io/#strate-3d), les [données et simulations](https://egalland.github.io/#bodyos), le [cinéma et la vidéo](https://egalland.github.io/#la-commune), les [cartes et l’exploration](https://egalland.github.io/#atlas) et la [création](https://egalland.github.io/#inktober).

`portfolio/selection.json` rassemble les textes, les liens publics et les illustrations des 38 projets. Les outils internes sont présentés par leur usage, avec des illustrations originales sans données métier. Les démos et les dépôts accessibles sont indiqués séparément.

## À l’affiche

[Manipuler les démonstrations](https://egalland.github.io/#demos) directement dans Curseur, ou ouvrir une présentation depuis la fiche du projet dans l’un des quatre parcours. Sur l’accueil, les six onglets réagissent aussi aux flèches du clavier.

| Présentation | Interaction | Projet public |
| --- | --- | --- |
| [REWIND](https://egalland.github.io/projets/rewind/) | Faire défiler les boîtiers et retourner un film. Le lien du club ouvre la collection de démonstration. | [Vidéoclub](https://github.com/egalland/rewind-videoclub/tree/66e5e26db69aae2f1abad921a7fcd71a39713dd5) |
| [MUE](https://egalland.github.io/projets/mue/) | Tourner la maquette, essayer cinq châssis et séparer les modules. Les rendus des structures prennent le relais sans WebGL. | [Géométrie de MUE](https://github.com/egalland/mue-robot/tree/12f05d4b07d6ed88746ff2b4f1d6bba43323c343) |
| [Fracture](https://egalland.github.io/projets/fracture/) | Espacer puis réunir les trente fragments du bouquet. [Le jour 25](https://egalland.github.io/25/) ouvre directement l’atelier complet. | [Atelier](https://github.com/egalland/fracture) |
| [Folio](https://egalland.github.io/projets/folio/) | Choisir les projets à montrer. Les signets se retrouvent dans la [démo à huit projets fictifs](https://egalland.github.io/projets/folio/collection/) sur le même navigateur. | [Inventaire de démonstration](https://github.com/egalland/folio-inventaire/tree/9898f2f44ec0c0b8fd9799409b878b91d7b7b31a) |
| [Vigie](https://egalland.github.io/projets/vigie/) | Suivre les changements de trois offres fictives et gérer des favoris le temps de la visite. | [Vigie](https://github.com/egalland/vigie-emplois) |
| [STI3D](https://egalland.github.io/projets/sti3d/) | Simuler l’impression d’un vase, changer de filament et voir évoluer un stock fictif. L’ancre historique `#strate-3d` reste disponible. | [STI3D](https://github.com/egalland/sti3d) |

Les fiches utilisent les illustrations et les modèles des versions publiques. Les interactions s’exécutent dans le navigateur. Les démos de Vigie et de STI3D sont des illustrations du fonctionnement de ces outils. Elles ne contactent ni site d’emploi ni imprimante. La maquette de MUE illustre un concept de robot.

`scripts/studio.mjs` produit les six pages et les contenus de l’accueil à partir de la sélection. Les scènes et leurs ressources se trouvent dans `portfolio-assets/studio/`. La version de Three.js embarquée avec MUE est accompagnée de sa licence MIT. La démo autonome de Folio comprend les licences de DM Sans et de Lucide.

## Games

[Choisis ton jeu](https://egalland.github.io/games/) parmi les 16 jeux jouables dans le navigateur. Utilise les filtres **Solo** ou **À plusieurs**. Le survol d’une cartouche ou la navigation avec les flèches actualise l’illustration, le nombre de joueurs et le résumé. Un clic ou la touche Entrée lance le jeu. Sur écran tactile, touche une cartouche pour la sélectionner, puis **Jouer** ou la même cartouche pour l’ouvrir. Le bouton **Partager** permet de copier ou d’envoyer l’adresse de la salle.

La [fiche Kikalmo](https://egalland.github.io/#kikalmo) propose une mini-démo. Son bouton et l’affiche de Games ouvrent directement [kikalmo.fr](https://kikalmo.fr/). [CinéBoom](https://egalland.github.io/#cineboom), [Spectra](https://egalland.github.io/#spectra) et [Dames de porcelaine](https://egalland.github.io/games/#dames-de-porcelaine) renvoient eux aussi vers leurs sites respectifs.

La salle inclut également les jeux du [calendrier Inktober](https://egalland.github.io/inktober-2026/), dont [Labyrinthe mouvant](https://egalland.github.io/labyrinthe-mouvant/) et [Engin · Dispano Tycoon](https://egalland.github.io/engin-dispano/), ce dernier publié depuis son propre dépôt. Une dix-septième affiche présente [Le Reliquaire](https://egalland.github.io/#reliquaire), une enquête sur place réservée aux équipes invitées.

### Mise à jour du catalogue

Les modes de jeu, les descriptions des affiches et les jeux supplémentaires sont dans `portfolio/games.json`. Pour les jeux communs aux deux pages, `scripts/arcade.mjs` reprend le titre et l’adresse du portfolio. Les visuels se trouvent dans `portfolio-assets/selection/` et les dossiers des jeux.

Après une modification, exécuter `node scripts/build-portfolio.mjs` pour reconstruire les quatre parcours, les six démos et Games. Si les titres de Chrome ont changé, relancer `python scripts/render-chrome-titles.py`. Vérifier ensuite les pages avec `node --test tests/*.test.mjs`.

### Jeux hébergés dans le dossier games

| Jeu | Joueurs | Source et historique |
| --- | --- | --- |
| [Green Room](https://egalland.github.io/games/greenroom/) | 1 à 8 | [egalland/green-room](https://github.com/egalland/green-room) |
| [Solvane](https://egalland.github.io/games/solvane/) | 1 ou 2 sur le même écran | [egalland/solvane](https://github.com/egalland/solvane) |
| [Kōban](https://egalland.github.io/games/koban/) | 1 à 6 | [egalland/koban](https://github.com/egalland/koban) |
| [Plan Large](https://egalland.github.io/games/plan-large/) | Solo | [egalland/plan-large](https://github.com/egalland/plan-large) |

GitHub Pages héberge les interfaces statiques et les illustrations des quatre jeux. Green Room, Kōban et Plan Large utilisent chacun leur API ChatGPT Sites et leur base existante. Les dossiers publiés ne contiennent ni données de joueurs ni secrets. Conserver les répertoires lors d’une mise à jour, la page de sélection réutilise leurs images et polices.

### Solvane

[Entre dans la Clairière d’Ambre](https://egalland.github.io/games/solvane/). Choisis un héros, puis touche une créature pour jouer en solo ou sélectionne **Duel local** pour jouer à deux sur le même écran. Les préférences et la progression restent dans le navigateur. Le jeu n’ouvre ni salon ni connexion à un serveur de partie.

Pour reconstruire cette édition, utiliser un clone du dépôt public [egalland/solvane](https://github.com/egalland/solvane/tree/7e03f9a1caf08ef12b07bb077b1f58065d3dcaa6) contenant la révision `7e03f9a`. Préparer dans un dossier de travail séparé les versions `esbuild@0.28.0`, `react@19.2.6`, `react-dom@19.2.6`, `scheduler@0.27.0` et `lucide-react@1.31.0`. Lancer depuis ce dépôt `node scripts/build-solvane.mjs <clone-de-solvane> <dossier-node_modules>`. Le script lit les fichiers de cette révision, associe `portfolio/solvane.tsx` aux composants de jeu et copie les graphismes et licences dans `games/solvane/`. Le clone source reste intact.

### Kōban

[Crée un salon](https://egalland.github.io/games/koban/) et partage le code avec tes amis. Les salons et le classement public sont les mêmes que sur [le site ChatGPT](https://koban.emmanuel-galland117.chatgpt.site/). Sur Pages tu joues en invité. Ouvre le site ChatGPT avant de commencer pour enregistrer tes prochains gains sur ton compte.

Avec Node.js 24, exécuter `npm ci` et `node tools/pages/build.mjs` dans le dépôt de Kōban. Publier le contenu de `out/games/koban/` dans `games/koban/`.

### Plan Large

[Explore les 80 fresques](https://egalland.github.io/games/plan-large/) et retrouve les titres cachés. Les deux adresses partagent le classement. Le profil de navigateur est propre à chaque adresse. Pour poursuivre une partie commencée sur ChatGPT, utilise [le site d’origine](https://plan-large.emmanuel-galland117.chatgpt.site/).

Le dossier `games/plan-large/` provient de l’export GitHub Pages documenté dans le [dépôt de Plan Large](https://github.com/egalland/plan-large). Conserver le répertoire des fresques et ses vignettes dans cet export.

### Green Room

[Jouer à Green Room](https://egalland.github.io/games/greenroom/) ouvre le jeu directement sur le portfolio. Lance une manche en solo, rejoins un salon libre sans code ou crée un salon privé sur invitation. Les joueurs du [site d’origine](https://green-room.emmanuel-galland117.chatgpt.site/) et de GitHub Pages partagent la même liste de salons libres. Le serveur du jeu valide les mots, synchronise les manches et calcule les raretés. Les statistiques personnelles restent dans le navigateur, séparément sur chaque site.

Le dossier `games/greenroom/` contient le client compilé depuis [egalland/green-room](https://github.com/egalland/green-room). Pour le régénérer, lancer `npm ci` puis `node tools/pages/build.mjs` dans le dépôt du jeu avec Node.js 24 et reprendre le contenu de `out/games/greenroom/`. Le code source et son historique complet restent disponibles dans le dépôt du jeu.

## Organisation

- `index.html` : présentation Curseur et mini-démo Kikalmo.
- `portfolio-assets/themes/construction.mjs` et `construction-parts.mjs` pilotent le tracé des cadres et du ruban, la frappe et le déplacement des éléments.
- `portfolio-assets/themes/choreography.mjs` : placement et durée tirés au hasard, inclinaison issue du mouvement, contournements ponctuels et deux incidents au maximum (chute et retournement 3D).
- `portfolio-assets/portfolio.mjs` : ouverture de Curseur par défaut et passage vers les autres vues au projet en cours.
- `points/index.html`, `points/app.js`, `points/style.css` : scène fixe et 48 tableaux, dont les 17 tableaux d’origine, avec morphing 3D des points au défilement et au clavier.
- `points/assets/` : ressources et polices originales conservées sans altération.
- `portfolio/content.json` : source commune des projets et liens. `portfolio/cv.json` contient le parcours, les compétences et la formation affichés dans Tour. `scripts/build-portfolio.mjs` génère les quatre vues depuis leurs gabarits.
- `inktober-2026/` : calendrier, registre des projets, statistiques et leurs sources ; `/inktober/` reste aussi une adresse d’accès.
- Un dossier portant le nom du projet : version jouable ou accès à sa version serveur.
- Les anciens noms et les numéros de jours : raccourcis vers les adresses nommées, pour conserver les liens partagés.
- `arrival/` : introduction du calendrier ; `tests/` : contrôles du calendrier et des routes.
- `elec/` : configurateur pédagogique de tableau électrique en 3D ([démo](https://egalland.github.io/elec/), [sources et historique](https://github.com/egalland/elec)).
- `redim/` et `livre/` : outils autonomes ; `kikalmo/` : accès au jeu multijoueur hébergé ; `sans-voyelles/` : ancienne adresse conservée.

## Applications

| Jour | Application | Accès | Hébergement | Sources |
|---|---|---|---|---|
| 01 | One More Thing | [/one-more-thing/](https://egalland.github.io/one-more-thing/) | GitHub Pages | [egalland/one-more-thing](https://github.com/egalland/one-more-thing) |
| 02 | Le Reliquaire | [Fiche publique](https://egalland.github.io/#reliquaire) | Jeu sur place | [egalland/le-reliquaire](https://github.com/egalland/le-reliquaire) |
| 03 | Micro · Habitudes | [/micro-habitudes/](https://egalland.github.io/micro-habitudes/) | GitHub Pages | [egalland/micro-habitudes](https://github.com/egalland/micro-habitudes) |
| 04 | Cactocalypse | [/cactocalypse/](https://egalland.github.io/cactocalypse/) | GitHub Pages | [egalland/cactocalypse](https://github.com/egalland/cactocalypse) |
| 05 | Ghost Slap | [/ghost-slap/](https://egalland.github.io/ghost-slap/) | GitHub Pages | [egalland/ghost-slap](https://github.com/egalland/ghost-slap) |
| 06 | Le garde du pont | [/le-garde-du-pont/](https://egalland.github.io/le-garde-du-pont/) | GitHub Pages | [egalland/le-garde-du-pont](https://github.com/egalland/le-garde-du-pont) |
| 07 | Panique | [/panique/](https://egalland.github.io/panique/) | GitHub Pages | [egalland/panique](https://github.com/egalland/panique) |
| 08 | Carnet du compost | [/carnet-du-compost/](https://egalland.github.io/carnet-du-compost/) | GitHub Pages | [egalland/carnet-du-compost](https://github.com/egalland/carnet-du-compost) |
| 09 | ASTRE BRUT | [/astre-brut/](https://egalland.github.io/astre-brut/) | GitHub Pages | [egalland/astre-brut](https://github.com/egalland/astre-brut) |
| 10 | Archives du Voile | [/archives-du-voile/](https://egalland.github.io/archives-du-voile/) | GitHub Pages | [egalland/archives-du-voile](https://github.com/egalland/archives-du-voile) |
| 11 | Le Cabinet des impossibles | [/cabinet-des-impossibles/](https://egalland.github.io/cabinet-des-impossibles/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/cabinet-des-impossibles) |
| 12 | La fronde de Cthulhu | [/la-fronde-de-cthulhu/](https://egalland.github.io/la-fronde-de-cthulhu/) | GitHub Pages | [egalland/la-fronde-de-cthulhu](https://github.com/egalland/la-fronde-de-cthulhu) |
| 13 | Priorités fragiles | [/priorites-fragiles/](https://egalland.github.io/priorites-fragiles/) | GitHub Pages | [egalland/priorites-fragiles](https://github.com/egalland/priorites-fragiles) |
| 14 | Dames de porcelaine | [/dames-de-porcelaine/](https://egalland.github.io/dames-de-porcelaine/) | Serveur externe | [egalland/dames-de-porcelaine](https://github.com/egalland/dames-de-porcelaine) |
| 15 | Petites victoires | [/petites-victoires/](https://egalland.github.io/petites-victoires/) | GitHub Pages | [egalland/petites-victoires](https://github.com/egalland/petites-victoires) |
| 16 | Pas maladroits | [/pas-maladroits/](https://egalland.github.io/pas-maladroits/) | GitHub Pages | [egalland/pas-maladroits](https://github.com/egalland/pas-maladroits) |
| 17 | ENGIN — Dispano Tycoon | [/engin-dispano/](https://egalland.github.io/engin-dispano/) | GitHub Pages | [egalland/engin-dispano](https://github.com/egalland/engin-dispano) |
| 18 | Le Cabinet des impossibles | [/cabinet-des-impossibles/](https://egalland.github.io/cabinet-des-impossibles/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/cabinet-des-impossibles) |
| 19 | Labyrinthe mouvant | [/labyrinthe-mouvant/](https://egalland.github.io/labyrinthe-mouvant/) | GitHub Pages | [egalland/labyrinthe-mouvant](https://github.com/egalland/labyrinthe-mouvant) |
| 20 | Le Cabinet des impossibles | [/cabinet-des-impossibles/](https://egalland.github.io/cabinet-des-impossibles/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/cabinet-des-impossibles) |
| 21 | Atelier Héros | [/atelier-heros/](https://egalland.github.io/atelier-heros/) | GitHub Pages | [egalland/atelier-heros](https://github.com/egalland/atelier-heros) |
| 22 | Innsmouth — Le port oublié | [/phare/](https://egalland.github.io/phare/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/phare) |
| 23 | Élégant — Sculptures de données | [/elegant/](https://egalland.github.io/elegant/) | GitHub Pages | [egalland/elegant](https://github.com/egalland/elegant) |
| 24 | Four en route | [/four-en-route/](https://egalland.github.io/four-en-route/) | GitHub Pages | [egalland/four-en-route](https://github.com/egalland/four-en-route) |
| 25 | Fracture — L’atelier des petits éclats | [/fracture/](https://egalland.github.io/fracture/) | GitHub Pages | [egalland/fracture](https://github.com/egalland/fracture) |
| 26 | Le Cabinet des impossibles | [/cabinet-des-impossibles/](https://egalland.github.io/cabinet-des-impossibles/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/cabinet-des-impossibles) |
| 27 | Le Cabinet des impossibles | [/cabinet-des-impossibles/](https://egalland.github.io/cabinet-des-impossibles/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/cabinet-des-impossibles) |
| 28 | Le Cabinet des impossibles | [/cabinet-des-impossibles/](https://egalland.github.io/cabinet-des-impossibles/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/cabinet-des-impossibles) |
| 29 | Le Cabinet des impossibles | [/cabinet-des-impossibles/](https://egalland.github.io/cabinet-des-impossibles/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/cabinet-des-impossibles) |
| 30 | Biscuit du jour | [/biscuit-du-jour/](https://egalland.github.io/biscuit-du-jour/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/biscuit-du-jour) |
| 31 | Le Cabinet des impossibles | [/cabinet-des-impossibles/](https://egalland.github.io/cabinet-des-impossibles/) | GitHub Pages | [egalland/egalland.github.io](https://github.com/egalland/egalland.github.io/tree/master/cabinet-des-impossibles) |

## Sauvegardes et hébergement

Atelier Héros et Priorités fragiles fonctionnent sur GitHub Pages avec une sauvegarde locale. Pour récupérer les données de leur ancienne adresse ChatGPT, exporter puis importer le fichier JSON dans la nouvelle version. Aucun transfert automatique entre origines.

Le Reliquaire, Dames de porcelaine et Kikalmo utilisent un serveur pour leurs données ou salons partagés. Une page GitHub qui redirige vers eux ne constitue pas un hébergement autonome du jeu.

## Statistiques

Les durées et tarifs sont dans `inktober-2026/calendar.json`. Les estimations complétées le 23 octobre sont justifiées dans `inktober-2026/metrics-sources.json`. Les coûts sont des valorisations indicatives à 35 €/h et 40 €/h, pas des factures ou une économie mesurée. Les deux nouvelles estimations Atelier Héros et Innsmouth ont une confiance faible.

## Vérification

```sh
node tests/check-calendar.mjs
node tests/check-routes.mjs
```

Les dépôts sources conservent leur historique. Les archives `source-history/atelier-heros.bundle` et `source-history/priorites-fragiles.bundle` contiennent aussi tous leurs commits, auteurs et dates, récupérables avec `git clone <archive.bundle>`. La publication du contenu Pages passe par un commit d’intégration via la connexion GitHub ; le push Git natif n’était pas authentifié.

## Historique du portfolio

Les 14 commits de la démo Chrome sont conservés dans `source-history/portfolio-chrome.bundle`. Pour restaurer le dépôt de la démo, exécuter `git clone source-history/portfolio-chrome.bundle chrome-original`. La version intégrée à GitHub Pages est servie depuis `chrome/` et lit les données communes du portfolio.

Les huit commits disponibles du portfolio d’origine sont conservés exactement dans `source-history/portfolio-cursors.bundle`, avec leurs auteurs, dates, parents et identifiants Git. Le détail et les commandes de restauration figurent dans `source-history/portfolio-cursors.md`. La publication Pages est un commit d’intégration via la connexion GitHub, car le push Git natif n’est pas authentifié. Aucun commit antérieur n’a été reconstruit ou inventé.


## Cartographie Market Plus

La carte réelle des composants et de leurs dépendances est disponible à part sur [/map/](https://egalland.github.io/map/) : 259 composants, 925 liaisons, filtres par famille, recherche et fiches de dépendances. Elle reprend la vue « Explorer le code » de Point marché, avec son moteur Three.js et une projection 2D de secours. Les références et les quatre étapes de source disponibles sont conservées dans `map/SOURCE.md` et `map/source-history.patch`.

L’accueil conserve la présentation de Market Plus et son aperçu schématique, sans carte embarquée ni lien vers l’outil interne.

## Thèmes du portfolio

Pour changer le contenu, modifier `portfolio/content.json`, puis exécuter :

```sh
node scripts/build-portfolio.mjs
node --test tests/portfolio-*.test.mjs
```

Le sélecteur conserve le projet consulté. Le paramètre `?theme=points` ouvre Points et `?theme=chrome` ouvre Chrome. Les adresses `/?theme=dossier` et `/dossier/` donnent accès au même CV. Le raccourci `/curseurs/` reste disponible.

**Curseur** compose l’accueil à chaque nouvelle visite. Les pointeurs écrivent le nom, tracent le ruban et assemblent les boutons et le bandeau Games. Ils poursuivent le montage des projets, de l’Atelier, du calendrier, des savoir-faire et du contact à mesure du défilement. Les pointeurs libres longent ensuite les visuels et s’écartent de la souris.

Dans **Parcours**, « Rejouer la construction » ramène à l’accueil et relance les gestes. Les liens et les mini-démos restent utilisables pendant le montage. La pause et le réglage de réduction des animations du système affichent immédiatement le contenu. Un lien direct vers un projet ouvre sa fiche déjà assemblée.

**Points** propose 48 tableaux. La molette, le balayage et les flèches changent de tableau. La constellation permet de rejoindre une rubrique.

**Chrome** présente 44 chapitres. On peut les parcourir au clavier, faire défiler la chaîne, déplacer le curseur de la réglette ou choisir un maillon du sommaire.

Dans **Points** et **Chrome**, la barre du bas affiche chaque étape, sa rubrique et sa position. La molette fait défiler les miniatures. Le bouton **Sommaire** ouvre la liste complète. Les flèches du clavier permettent de s’y déplacer.

**Tour** garde les étages à droite sur ordinateur et en bas sur mobile. Les chevrons, les flèches horizontales et le glissement explorent le panorama. Les objets numérotés et les raccourcis sous le décor ouvrent les mêmes fiches. Le plan de la tour rassemble les 38 projets de la sélection, ainsi que Pills, Atelier du livre et Redim.

La touche Échap ferme les menus. Le clic droit sur le fond ouvre le menu de la vue dans Curseur, Points et Chrome.

Aucun sous-site n’est déplacé : `/inktober/`, `/inktober-2026/`, `/livre/`, `/redim/`, `/elec/`, `/map/` et les autres dossiers conservent leurs chemins. Market Plus ouvre uniquement la cartographie publique.

Les huit commits du modèle Points sont conservés dans `source-history/portfolio-points.bundle.b64.*`, avec leurs auteurs, dates, identifiants et parents. Leur intégrité reste testée. La restauration ajoute un commit à l’historique existant.

Les contrôles couvrent le contenu partagé, les routes, les trajectoires des curseurs, les menus et le passage d’un thème à l’autre. Les essais mobiles utilisent des formats de téléphone simulés dans Chromium et WebKit.

### Sélection du portfolio

L’accueil présente quatre domaines de pratique. La rubrique Savoir-faire relie chaque geste à un projet. Pills, plateforme de critique culturelle, figure dans les quatre vues avec [son dépôt public](https://github.com/egalland/Pills).

L’Atelier présente Atelier du livre, Redim et Atlas, puis les projets de cartographie associés. Four en route et Biscuit du jour sont retirés de la sélection, sans suppression de leurs sous-sites. Inktober dispose d’une section dédiée et de sa propre entrée dans les navigations Curseurs et Points. Les constantes de navigation Points correspondent aux 48 tableaux générés.
