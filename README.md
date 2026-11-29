# Expresse Driver

Application personnelle de suivi d'activité VTC (courses, dépenses, objectifs, tâches).
Elle s'installe sur l'écran d'accueil de l'iPhone et fonctionne sans réseau.

**Les données restent sur le téléphone.** Aucun serveur, aucun compte.
Ce dépôt ne contient que le code.

## Installer sur l'iPhone
1. Ouvrir le lien de l'application dans **Safari**.
2. Toucher le bouton **Partager** (le carré avec une flèche).
3. Choisir **Sur l'écran d'accueil**, puis **Ajouter**.
4. Toujours ouvrir l'application par son icône (Safari garde des données séparées).

## Sauvegarder
Réglages → **Sauvegarder maintenant** → **Enregistrer dans Fichiers** (iCloud Drive conseillé).
Pour revenir en arrière : Réglages → **Restaurer une sauvegarde**.
Supprimer l'icône de l'application efface les données.

## Organisation du code
| Dossier | Rôle |
|---|---|
| `index.html`, `manifest.json`, `icons/` | Page, nom et icône |
| `sw.js` | Fonctionnement hors connexion |
| `css/` | Apparence (`base.css` contient les couleurs) |
| `js/calculs/` | Calculs purs, testés automatiquement |
| `js/donnees/` | Enregistrement sur le téléphone |
| `js/composants/` | Compteur, graphiques, panneaux, animations |
| `js/ecrans/` | Un fichier par écran |
| `js/formulaires/` | Saisies (course, dépense, journée…) |
| `tests/` | Vérifications : `npm test` |

## Modifier l'application
1. Changer les fichiers, puis lancer `npm test`.
2. Si un fichier est ajouté : mettre à jour la liste de `sw.js` (`sh outils/liste-fichiers.sh`).
3. **Augmenter le numéro dans `sw.js`** (`ed-v1` → `ed-v2`), sinon le téléphone garde l'ancienne version.
4. Envoyer : `git add -A && git commit -m "Ce qui change" && git push`.

Essayer sur l'ordinateur : `python3 -m http.server 8000` puis ouvrir `http://localhost:8000`.

## Police
Saira, licence SIL Open Font (voir `fonts/LICENCE-Saira.txt`).
