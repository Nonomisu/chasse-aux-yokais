# Développement de Chasse aux Yokais

L'appli (`index.html` et `app.js` à la racine) est **générée** : on ne modifie jamais ces deux fichiers à la main.

| Fichier | Rôle |
|---|---|
| `dev/apercu.html` | Source de l'interface et de toute la logique. Page autonome, sans base de données. |
| `dev/persist.js` | Ce que `sync.js` lit et enregistre (`window.RP_APP`). |
| `dev/discord-part.js`, `dev/push-part.js`, `dev/admin-part.js` | Récaps Discord, notifications, invitations des joueurs. |
| `dev/jeu-mj-part.js`, `dev/jeu-mj.css` | Fiche de jeu temporaire du MJ. |
| `dev/build.py` | Transforme l'aperçu en appli ; chaque remplacement est vérifié. |
| `dev/version-test/` | Fabrique la version test (`demo/index.html`) avec des données d'exemple. |
| `sync.js` | Connexion Google, lecture et écriture Firestore, mises à jour en direct. |

## Modifier l'appli

```
python3 dev/build.py                 # index.html et app.js
python3 dev/build.py test            # test/ : même base, rien n'y est enregistré
python3 dev/version-test/fabriquer.py demo/index.html dev/version-test/fiche.json 15
python3 -m http.server 8765          # dans un autre terminal, à la racine
node dev/tests/contrats.js 420       # puis 1280 : appli complète avec une base simulée
node dev/tests/icones.js 420         # puis 1280 : les icônes au choix, sans doublon ni débordement
node dev/tests/demo.js 420           # puis 1280 : version test, toutes les pages
node dev/tests/menu-fixe.js 420      # puis 1280 : la liste des noms ne bouge pas quand on change de page
```

## Données Firestore

- `access/{adresse}` : `player`, `role` (`admin` ou `joueur`), créé par l'admin
- `players/{id}` : nom, couleur, rôle, `mj`
- `characters/{id}` : activités ajoutées ou retirées, lieux, catégories
- `days/{id}/months/{AAAA-MM}` : un champ par jour ; `fiche` et `fiche~{clé}` : fiche de personnage et ses images ; `{jour}~shot` : capture
- `extras/{id}/months/{AAAA-MM}` : compléments des fiches recopiées de Journée RP
- `today/{id}` : résumé public de la journée validée
- `joins/{id}` : demandes de participation à une activité
- `news/{clé}`, `pushSubs/{joueur}/subs/{id}` : nouvelles et abonnements aux notifications
- `shared/global`, `shared/day-AAAA-MM-JJ`, `shared/recaps-AAAA-MM-JJ`, `shared/countdown`, `shared/discord` (webhook)
- `shared/events`, `shared/projects` (enquêtes), `shared/inventaires`, `shared/partie` (fiches de jeu du MJ)
- `shared/actualites` : `{ items: { id: article et son fil d'actions et de suites } }`
- `shared/contrats` : `{ items: { clé: contrat d'Unegen accepté, refusé ou terminé } }` ; une offre non prise n'y figure pas

Les règles de sécurité sont dans la console Firebase, pas dans le dépôt.
