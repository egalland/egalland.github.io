# Python FM · La piste fantôme

- [Ouvrir le cours](https://egalland.github.io/py/)
- [Télécharger le mémo, l’examen et le corrigé](https://egalland.github.io/py/PythonFM-Impression.pdf)

Le dossier `py/` contient le site statique. Les liens et les QR codes des PDF de cette copie pointent vers `https://egalland.github.io/py/`. Chaque navigateur conserve la progression sur le domaine où le cours est ouvert.

## Historique des sources

L’archive [python-fm.bundle](python-fm.bundle) conserve les six commits Git d’origine de la branche `main`, avec leurs identifiants, dates, auteurs et relations de parenté. On peut la restaurer depuis la racine du dépôt.

```sh
git clone source-history/python-fm.bundle python-fm-source
cd python-fm-source
git fsck --full
git log --reverse --oneline
python3 build.py
node check.cjs
```

Le premier commit est `b0efa6f37b06319758467d8ae6a270b729a2aa69`. La version publiée correspond au commit `51d3544fac3bfd0cc5917fe0ce8972fcd0f04706`. Les PDF de cette branche conservent les liens et QR codes de l’hébergement d’origine.

Empreinte SHA-256 de l’archive

```text
e34bc609a5d2eb025565dbbd31ecc4167fa19376d84216a9b1aa51ea07a22f83
```
