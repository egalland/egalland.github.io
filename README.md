# Green Room

Jeu de culture générale en français sur un plateau télé extraterrestre. Joue en solo ou à plusieurs dans un salon libre ou privé, jusqu’à huit joueurs.

[Jouer sur GitHub Pages](https://egalland.github.io/games/greenroom/) · [Jouer sur le site d’origine](https://green-room.emmanuel-galland117.chatgpt.site/)

Les deux adresses partagent les mêmes salons, le classement des manches et les compteurs de rareté. Tu peux créer un salon sur l’une et le rejoindre depuis l’autre avec son code. Le lien copié reste sur l’adresse du jeu où tu l’as créé. Le pseudo mémorisé, l’alien, le son et les statistiques personnelles sont propres à chaque site sur cet appareil.

## Jouer

1. Saisis ton pseudo et ouvre « Changer » pour choisir parmi douze aliens. Chaque joueur a son propre pseudo et son propre personnage.
2. Choisis comment jouer.
   - **Jouer en solo** lance la manche dès que tu choisis un thème. Tu peux passer sans attendre, consulter ton bilan et enchaîner les manches. Les autres joueurs ne peuvent pas entrer dans ta partie.
   - **Salons libres** affiche les salons actifs avec des places disponibles. Rejoins-en un sans code. Si une manche est en cours, tu regardes la fin et tu joues dès la suivante.
   - **Créer un salon** permet de choisir entre un salon libre et un salon privé. Les salons libres affichent le pseudo et l’alien de l’hôte, le thème, le nombre de joueurs et l’état de la partie. Les salons privés et les anciens salons restent accessibles uniquement par lien ou par code à six caractères.
   - **Entrer un code** permet de rejoindre directement un salon sur invitation.
3. Choisis l’un des 28 thèmes ou laisse le hasard décider. Le tirage écarte les thèmes déjà joués avant de reprendre un cycle.
4. Trouve dix réponses différentes et valide-les une par une. Deux joueurs peuvent donner la même réponse. Vous voyez la progression et les réactions des autres. Leurs mots restent secrets jusqu’au bilan.
5. Une bonne réponse rapporte entre 10 et 13 points selon sa rareté. Le premier à en trouver dix gagne 50 points de plus, le deuxième 15, puis le bonus baisse de 2 points par place. Même avec dix réponses courantes, le premier à finir remporte la manche.
6. Tu peux abandonner sans perdre tes points. Chaque participant, même après avoir terminé ou abandonné, peut demander à passer. La majorité stricte des participants connectés suffit. Quand tout le monde a terminé ou abandonné, le bilan apparaît automatiquement.

Le temps individuel s’arrête à la dixième réponse, à l’abandon ou à la fin de manche. Le bilan le divise par le nombre de bonnes réponses. Avec zéro bonne réponse, il affiche un tiret. Les doublons et propositions ambiguës sont exclus du calcul du taux de réussite. Déplie la ligne d’un joueur pour voir ses réponses. Les points se cumulent sur toutes les manches de la partie, solo compris.

## Le direct

Ouvre **Règles du jeu → Teste les réactions** sur l’accueil. Choisis lequel des deux aliens buzze et appuie sur l’un des six boutons pour observer le duo. Cette répétition ne crée aucun salon et ne modifie aucune statistique.

- Le décompte démarre à l’heure annoncée par le salon. Les projecteurs balayent le plateau, le public s’anime et un roulement de tambour accompagne le départ.
- Sur ordinateur, les aliens encadrent la zone des réponses. Sur téléphone, les pupitres prennent place au-dessus de la saisie. Les noms, les scores et les dix segments de progression restent liés à chaque candidat.
- Appuie sur Entrée ou touche la coche. Ton alien frappe son buzzer. La main reste sur le bouton pendant la vérification. La coche verte confirme une nouvelle réponse et la croix rouge indique un refus, y compris si le mot est déjà dans ta liste ou s’il est ambigu. Le jeu précise la raison sous le champ.
- Ton alien salue chaque bonne réponse. Les séries et la neuvième réponse ont un signal particulier. Les yeux étoilés annoncent un mot rare. Un mot très rare déclenche aussi une exclamation du public et des confettis.
- Une erreur déclenche une grimace et un bref tremblement du bandeau. Un doublon ou un mot ambigu fait hésiter le personnage et préserve ta série.
- Les autres candidats se tournent vers le pupitre qui buzze. Ils hochent la tête pour une bonne réponse, éclatent de rire en cas d’erreur et sursautent pour un mot très rare, même si c’est le dixième. Ils regardent en silence lors d’un doublon ou d’une ambiguïté.
- Le premier à dix réponses lève la coupe. Les autres peuvent encore jouer. Au bilan, chaque joueur voit son résultat à côté du gagnant. Une manche passée sans gagnant reste sans trophée.

Le bouton haut-parleur active ou coupe le son du jeu. Le navigateur mémorise ce choix et attend ta première interaction avant de jouer des sons. Les bruitages s’arrêtent quand l’onglet passe en arrière-plan. Les appareils configurés pour réduire les animations affichent des poses fixes sans secousse ni confettis.

Le serveur joint un signal temporaire à la progression de chaque joueur. Il contient le type d’événement, l’heure et, le cas échéant, la rareté. Aucune proposition refusée ne circule. Le client ignore les signaux périmés et les événements déjà reçus. Ces effets n’ajoutent aucun point.

## Rareté et comptage

| Rareté | Part estimée des participants qui donnent cette réponse | Points |
| --- | --- | --- |
| Courante | 35 % ou plus | 10 |
| Peu courante | De 15 % à moins de 35 % | 11 |
| Rare | De 5 % à moins de 15 % | 12 |
| Très rare | Moins de 5 % | 13 |

Pendant la partie, chaque mot accepté affiche ses points. Le bilan « Raretés » regroupe les réponses distinctes de la manche avec leurs occurrences dans la manche et le total sur ce thème dans tous les salons au moment du bilan. Déplie la ligne d’un joueur pour consulter ses réponses. Le détail des statistiques affiche aussi les points gagnés grâce à la rareté.

Le serveur compte chaque bonne réponse une seule fois par joueur, par thème et par manche, entraînements compris. Les fautes corrigées et les variantes partagent le même compteur. Une participation entre dans le calcul dès la première bonne réponse, même en cas d’abandon ultérieur. Les compteurs de la table `answer_counts` conservent uniquement le thème, la réponse officielle et son nombre d’utilisations. La ligne dont la réponse est vide totalise les participations pour ce thème. Ces agrégats survivent à la suppression des salons. L’historique commence à la publication de cette version.

Le fichier `game/rarity.ts` donne une estimation de départ fondée sur une sélection de réponses familières par thème, la notoriété supposée des personnalités, la population des communes et la spécialisation des termes. Les fréquences initiales sont indicatives. La part estimée suit la formule `(occurrences + 10 × fréquence initiale) / (participations + 10)`. Le poids de cette estimation diminue au fil des parties. Le jeu affiche « Estimée » pour une réponse sans occurrence antérieure. Le premier joueur à proposer un mot fixe sa valeur pour toute la manche. Les autres joueurs obtiennent donc les mêmes points, sans voir la réponse avant le bilan.

`game/history.ts` regroupe l’écriture des compteurs et celle du salon dans une transaction qui compare la version du salon. Un envoi en double ou une tentative concurrente rejetée ne peut pas incrémenter les compteurs. Les manches commencées avant la mise à jour gardent leur ancien barème jusqu’au bilan.

## Développement

### Version GitHub Pages

La commande `node tools/pages/build.mjs` produit le site statique dans `out/games/greenroom/` après `npm ci` sous Node.js 24. Le dossier contient le client React du jeu, ses styles, ses polices, les animations et les sons. La publication sur [le portfolio](https://github.com/egalland/egalland.github.io) conserve le chemin `games/greenroom/`. Pour une mise à jour, reconstruire le dossier depuis le dépôt du jeu et remplacer les fichiers du client dans ce seul répertoire.

Depuis `https://egalland.github.io`, le jeu contacte `https://green-room.emmanuel-galland117.chatgpt.site/api/room` sans cookie intersite. Le serveur accepte les requêtes JSON du portfolio et répond aux prérequêtes CORS sur cette route. Les autres installations utilisent leur route locale `/api/room`. Les jetons des joueurs restent dans le stockage de session de leur onglet et dans les échanges avec l’API. Les liens ne contiennent que le code du salon.

Les règles, les listes de réponses et la base D1 restent côté serveur. Un changement d’interface demande une nouvelle compilation du client Pages. Une modification des seules listes ne nécessite qu’une mise à jour du serveur. L’adresse d’origine reste disponible pour les anciennes invitations.

### Serveur et développement local

Utiliser Node.js 24 et npm. L’interface React tourne avec Vinext. Le serveur utilise un Worker et une base D1. Aucune clé de service externe n’est nécessaire en local. Exécuter ces commandes depuis la racine du dépôt.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_lonely_mandrill.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_stale_skin.sql
npm run dev
```

Appliquer chaque migration une seule fois, dans cet ordre. Sur une base existante, exécuter uniquement les migrations manquantes. Pour rejouer les contrôles du moteur et de la validation, utiliser les commandes suivantes.

```sh
node --test tests/game.test.mjs tests/hosting.test.mjs
node node_modules/typescript/bin/tsc --noEmit
```

Les règles se trouvent dans `game/engine.ts`. Le serveur traite chaque modification en vérifiant la version du salon, ce qui empêche une réponse simultanée d’écraser la précédente. Le fichier `app/api/room/route.ts` gère les sessions et renvoie une vue propre à chaque joueur. Le code du salon permet de rejoindre la partie. Le jeton d’une place reste dans l’onglet et ne figure pas dans le lien.

Le salon expire après 24 heures d’inactivité. Les anciennes lignes sont purgées lors de la création de nouveaux salons. Les pseudonymes, réponses et compteurs de la partie restent séparés du code. Le navigateur mémorise le dernier pseudo, le personnage choisi, la préférence sonore et les statistiques cumulées des bilans affichés. Aucun traceur publicitaire n’est intégré au jeu.

## L’enseigne et le plateau

L’enseigne alterne deux impulsions et un reflet en 2,8 secondes. L’accueil charge d’abord le logo fixe, puis sa version animée de 56 images sur ordinateur ou de 42 images sur téléphone. Le petit logo du salon reste fixe. L’animation de l’enseigne et les séquences d’inclinaison des projecteurs ne sont pas téléchargées si le navigateur demande une réduction des mouvements ou l’économie de données.

Les deux décors de `public/studio` partagent les mêmes gradins, le même sol réfléchissant et les mêmes couronnes lumineuses. Chaque projecteur pivote sur sa monture et s’incline au fil de 21 vues calculées dans Blender. Le faisceau suit la lentille. Le public et les lumières réagissent au lancement de la manche, aux trouvailles très rares et à la victoire.

Les pupitres ont un écran cyan ou rose. Le pseudo s’y inscrit pendant la saisie et garde sa casse et ses accents. Le salon mesure le texte après le chargement de la police et ajuste les noms longs sans retirer de lettres. `game/nickname.ts` applique les mêmes règles à l’accueil et sur le serveur.

### Les buzzers en jeu

Chaque bras est calculé dans Blender avec la peau, le costume, les doigts et les accessoires du personnage. Le jeu superpose uniquement le quart inférieur droit du cadrage et retourne le rendu pour le pupitre de droite. Le coude passe derrière le pupitre au départ et au retour. La huitième image correspond à la butée. Le bouton, les liserés du pupitre et les reflets dans le verre changent ensemble. Le claquement et le signal de validation suivent le contact.

Le décompte prépare les textures de `public/buzzer`. Le geste local commence avant le retour du serveur. En cas d’erreur réseau, le pupitre revient au repos sans faux verdict. Les joueurs reçoivent au plus quatre signaux par adversaire sur les 2,6 dernières secondes, sans mot saisi. Ils peuvent ainsi voir plusieurs gestes entre deux actualisations. Un vote et un abandon ne déclenchent pas le buzzer. Quand la dernière réponse clôt la manche, le jeu laisse le bras se retirer pendant une seconde avant d’afficher le bilan, une fois les temps et les scores arrêtés.

`app/Watch.tsx` mesure les places à chaque changement de disposition. `game/attention.ts` choisit l’un des huit angles de vue en tenant compte des pupitres en miroir. Les yeux partent avant la tête. Le verdict doit arriver et le bouton doit s’enfoncer avant que l’expression apparaisse. Si plusieurs joueurs buzzent ensemble, chacun termine son propre geste. Les autres regardent en priorité le mot très rare, puis l’erreur, puis la bonne réponse. Un seul bruitage collectif peut jouer à la fois.

### Refaire les rendus

Les images sont déjà livrées. Pour les régénérer, utiliser Python 3 avec Shapely 2, Blender 4.5, Node.js 24 et les dépendances du projet. Les commandes suivantes utilisent un shell compatible avec Bash à la racine du dépôt.

```sh
python tools/marque.py work/forme.json
render_part() {
  blender --background --factory-startup --python-exit-code 1 --python tools/plateau.py -- "$@"
}
render_part --part logo --width 1664 --samples 48
render_part --part logo --width 1056 --samples 24 --frames 56 --output work/pulse --png
node tools/pulse.mjs work/pulse
render_part --part arena --width 2560 --samples 116
render_part --part vertical --width 1160 --samples 104
render_part --part support --width 384 --samples 36
for side in aqua rose
do
  render_part --part "$side" --width 1050 --samples 50
done
for fan in fan-a fan-b
do
  render_part --part "$fan" --width 264 --samples 40
done
for lamp in cyan pink
do
  render_part --part "$lamp" --width 512 --samples 38
  render_part --part "$lamp" --width 384 --samples 22 --frames 21 --output work/tilt --png
done
node tools/optiques.mjs work/tilt

for position in up down
do
  for color in aqua rose green red
  do
    render_part --part "$position-$color" --width 1050 --samples 32 --png --output work/buzzer
  done
done
blender --background --factory-startup --python-exit-code 1 --python tools/studio.py -- --buzzer --output work/buzzer --size 896 --samples 44
node tools/buzzer.mjs work/buzzer
```

Pour sauvegarder la scène modifiable du logo avec ses images clés, lancer `render_part --part logo --width 2048 --samples 48 --png --save work/Green-Room-Logo.blend --save-only`. La boucle va de l’image 1 à l’image 56 à 20 images par seconde. L’image 57 reprend la pose initiale. La commande `node tools/pulse.mjs work/pulse work/Green-Room-Pulse.webp` exporte aussi la grande animation sur fond transparent.

## Personnages

Tu peux changer d’alien dans le salon et entre les manches, sans perdre tes points. La galerie indique les personnages déjà pris. Si deux amis choisissent le même personnage au même moment, le jeu propose au second de choisir un autre portrait pour rejoindre le salon.

Les douze figurines sont modélisées et éclairées dans Blender 4.5 avec Cycles. Le jeu charge les rendus transparents de `public/cast` pour limiter les calculs sur mobile. Les personnages sont définis dans `game/cast.ts` et affichés par `app/Characters.tsx`. Pour conserver les choix et les salons existants, garder les identifiants et l’ordre du tableau. Ajouter les nouveaux personnages à la fin.

Les personnages clignent des yeux, tournent la tête et saluent avec des gestes propres à leur tenue. Pip peint avec son pinceau, Paprika ouvre sa pince et Mochi présente un cœur. Les mouvements du regard, du coude, du poignet et des accessoires sont animés dans Blender. Chaque boucle dure 3,2 secondes.

Sur les mains organiques, la paume et les doigts partagent un maillage continu. Des clés de forme règlent l’écartement, la flexion et l’appui sur le bouton. Les doigts mécaniques de Pixel et la pince de Paprika ont leurs propres articulations. La seconde main se lève vers le visage pendant le fou rire et le sursaut.

Les grands pupitres utilisent les WebP animés de `public/cast/stage` (544 px, 20 images par seconde). Sur téléphone, dans la galerie, dans le salon et dans les classements, le jeu utilise les boucles de `public/cast/mini` (216 px, 15 images par seconde). Le portrait reste fixe si le navigateur signale une préférence pour moins d’animations ou pour l’économie de données, ou si le chargement de la boucle échoue.

Chaque personnage a aussi six séquences dans `public/cast/reactions`. Une planche WebP transparente regroupe les 12 ou 16 images d’un geste. Sur les grands pupitres, les réactions de `public/cast/close` utilisent des images de 400 pixels sur quatre colonnes. Le navigateur lit la planche pas à pas et peut rejouer deux fois de suite la même réaction. Les poses sont calculées dans Blender et les fichiers ne nécessitent aucune bibliothèque 3D sur le téléphone.

`public/cast/watch` contient huit planches directionnelles de vingt poses par personnage, plus un gros plan pour le duel. Les images font 224 px de côté sur les petits pupitres et 384 px en gros plan. Le jeu ne précharge qu’un angle par candidat. Les poses de regard servent aussi à revenir de face.

Les fichiers prêts à jouer sont fournis. Pour les recréer à la racine du projet avec Blender 4.5 puis Node.js et `sharp` 0.35.4, lancer les commandes suivantes après `npm ci`.

```sh
blender --background --factory-startup --python-exit-code 1 --python tools/studio.py -- --output public/cast --size 960 --samples 40
blender --background --factory-startup --python-exit-code 1 --python tools/studio.py -- --motion --size 576 --samples 14 --output work/images --blend work/scenes
node tools/loops.mjs work/images
blender --background --factory-startup --python-exit-code 1 --python tools/studio.py -- --output work/gestes --reactions all --size 432 --samples 20
node tools/reactions.mjs work/gestes
node tools/reactions.mjs work/gestes --large
blender --background --factory-startup --python-exit-code 1 --python tools/studio.py -- --output work/regards --watch e --size 432 --samples 19
blender --background --factory-startup --python-exit-code 1 --python tools/studio.py -- --output work/regards --watch se,s,sw,w,nw,n,ne --size 292 --samples 15
node tools/watch.mjs work/regards all
```

Pour ne produire que Ziggy, ajouter `--only ziggy` aux commandes Blender et `ziggy` aux commandes Node. Utiliser `--cpu` pour le calcul sur processeur. Pour les boucles de salutation, l’option `--blend` enregistre chaque scène avec ses courbes d’animation. En ajoutant `--save-only`, on peut ouvrir les modèles dans Blender sans lancer le rendu.

## Enrichir les listes

Les thèmes et les intitulés sont dans `game/themes.ts`. Les fichiers `game/data/catalogue.json`, `game/data/lexique.json` et `game/data/ajouts.json` définissent plus de 141 000 entrées sur 28 thèmes côté serveur. Les décomptes sont par thème, une même personne peut appartenir à plusieurs catégories. Les compléments de décembre 2026 incluent 4 024 nouveaux termes sur 14 thèmes du quotidien, des loisirs et de la nature. Un trait vertical sépare les entrées et le signe égal ajoute un alias à la même réponse. Ainsi, `Pêche|Fraise|Fruit de la passion=Maracuja` contient trois réponses. Les variantes de noms déjà enregistrés peuvent aussi être ajoutées dans `game/data/variantes.json` en conservant le libellé officiel comme clé, pour préserver les compteurs. Ajouter au moins dix entrées distinctes à chaque thème.

La validation ignore les accents, la ponctuation, la casse et les espaces. Elle rapproche les petites erreurs de frappe et les inversions de lettres selon la longueur du mot, avec un seuil plus strict pour les noms courts. Les listes sont finies et indicatives. Certains noms légitimes peuvent manquer et des rapprochements peuvent être imparfaits.

## Sources et crédits

- Les listes de personnes combinent des entrées éditoriales et des sélections de noms publics de [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) sous CC0, selon la nationalité ou les professions renseignées et le nombre de liens linguistiques. Les compléments incluent des personnalités historiques et des noms de scène. Les extractions du 28 décembre 2026 élargissent les sélections aux personnes ayant moins de liens interlangues et renforcent les sélections francophones, notamment dans le cinéma, le sport, le livre et la chanson.
- Les communes proviennent de l’[API Découpage administratif](https://geo.api.gouv.fr/decoupage-administratif/communes), données publiques françaises, extraction du 27 décembre 2026. Les noms identiques après normalisation ne comptent qu’une fois.
- Les autres listes sont éditoriales. Le lettrage original est tracé par `tools/marque.py`. Le logo, les projecteurs, les pupitres, le public et le décor sont modélisés dans `tools/plateau.py`. Les douze candidats sont créés par `tools/studio.py`.
- Les applaudissements, l’exclamation du public, le roulement, la transition, le rire et le souffle de surprise sont des bruitages originaux générés avec Sound. Les deux réactions collectives combinent deux voix du même effet à des hauteurs légèrement différentes. Les six MP3 se trouvent dans `public/sounds`. Les autres effets sont synthétisés avec Web Audio dans `app/showAudio.ts`.
- Polices [Russo One](https://fontsource.org/fonts/russo-one) de Jovanny Lemonad et [Space Grotesk](https://fontsource.org/fonts/space-grotesk) de l’équipe Space Grotesk. Les fichiers WOFF2 et leurs licences SIL OFL se trouvent dans `public/fonts`. Icônes Lucide.
