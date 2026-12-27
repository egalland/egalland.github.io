# Green Room

Jeu de culture générale en français, sur un plateau télé extraterrestre. Un salon accueille de deux à huit amis. Une personne seule peut lancer une manche d’entraînement.

## Jouer

1. Saisis un pseudo et crée un salon. Le jeu tire au sort ton alien, son costume et son chapeau. Deux personnes dans le même salon ne peuvent pas porter le même pseudo.
2. Partage le lien d’invitation ou le code à six caractères. Les salons ne sont pas répertoriés.
3. Choisis l’un des 28 thèmes ou laisse le hasard décider. Le tirage écarte les thèmes déjà joués avant de reprendre un cycle.
4. Trouve dix réponses différentes et valide-les une par une. Deux joueurs peuvent donner la même réponse. Seule la progression des adversaires est visible avant le bilan.
5. Conserve 10 points par bonne réponse. Le premier à en trouver dix gagne 50 points de plus, le deuxième 45, puis le bonus baisse de 5 points par place.
6. Tu peux abandonner sans perdre tes points. Chaque participant, même après avoir terminé ou abandonné, peut demander à passer. La majorité stricte des participants connectés suffit. Quand tout le monde a terminé ou abandonné, le bilan apparaît automatiquement.

Le temps individuel s’arrête à la dixième réponse, à l’abandon ou à la fin de manche. Le bilan le divise par le nombre de bonnes réponses. Avec zéro bonne réponse, il affiche un tiret. Les doublons et propositions ambiguës sont exclus du calcul du taux de réussite. Déplie la ligne d’un joueur pour voir ses réponses. Le classement général cumule les points dans le salon.

## Développement

Utiliser Node.js 24 et npm. L’interface React tourne avec Vinext. Le serveur utilise un Worker et une base D1. Aucune clé de service externe n’est nécessaire en local. Exécuter ces commandes depuis la racine du dépôt.

```sh
npm ci
npm run build
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_lonely_mandrill.sql
npm run dev
```

Appliquer la migration une seule fois par base locale neuve. Pour rejouer les contrôles du moteur et de la validation, utiliser les commandes suivantes.

```sh
node --test tests/game.test.mjs
node node_modules/typescript/bin/tsc --noEmit
```

Les règles se trouvent dans `game/engine.ts`. Le serveur traite chaque modification en vérifiant la version du salon, ce qui empêche une réponse simultanée d’écraser la précédente. Le fichier `app/api/room/route.ts` gère les sessions et renvoie une vue propre à chaque joueur. Le code du salon permet de rejoindre la partie. Le jeton d’une place reste dans l’onglet et ne figure pas dans le lien.

Le salon expire après 24 heures d’inactivité. Les anciennes lignes sont purgées lors de la création de nouveaux salons. Les pseudonymes, réponses et compteurs de la partie restent séparés du code. Le navigateur mémorise le dernier pseudo et les statistiques cumulées des bilans affichés. Aucun traceur publicitaire n’est intégré au jeu.

## Enrichir les listes

Les thèmes et les intitulés sont dans `game/themes.ts`. Les fichiers `game/data/catalogue.json` et `game/data/lexique.json` définissent les réponses côté serveur. Un trait vertical sépare les entrées et le signe égal ajoute un alias à la même réponse. Ainsi, `Pêche|Fraise|Fruit de la passion=Maracuja` contient trois réponses. Ajouter au moins dix entrées distinctes à chaque thème.

La validation ignore les accents, la ponctuation, la casse et les espaces. Elle rapproche les petites erreurs de frappe et les inversions de lettres selon la longueur du mot, avec un seuil plus strict pour les noms courts. Les listes sont finies et indicatives. Certains noms légitimes peuvent manquer et des rapprochements peuvent être imparfaits.

## Sources et crédits

- Les listes de personnes combinent des entrées éditoriales et des sélections de noms publics de [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) sous CC0, selon la nationalité ou les professions renseignées et le nombre de liens linguistiques. Les compléments incluent des personnalités historiques et des noms de scène.
- Les communes proviennent de l’[API Découpage administratif](https://geo.api.gouv.fr/decoupage-administratif/communes), données publiques françaises, extraction du 27 décembre 2026. Les noms identiques après normalisation ne comptent qu’une fois.
- Les autres listes sont éditoriales. Les éléments graphiques du plateau et des avatars sont des SVG composés dans `app/Art.tsx` et `app/Stage.tsx`.
- Polices [Fredoka](https://fontsource.org/fonts/fredoka) et [Titan One](https://fontsource.org/fonts/titan-one), licences SIL OFL livrées dans `public/fonts`. Icônes Lucide.
