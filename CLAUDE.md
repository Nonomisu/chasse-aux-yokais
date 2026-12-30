# Notes de travail : Chasse aux Yokais

À lire au début de chaque conversation sur ce dépôt, avec `README.md` et `dev/README.md`.

## Cette appli
- 4e appli RP de Nono (non développeur ; teste sur iPhone et PC). Groupe de chasseurs d'esprits, ambiance Chine et Japon. L'accueil s'appelle « Compendium ».
- Socle repris d'Iloh Khurdan. Couleurs de la fiche d'Hokkyoku (`t-yokai` : fond `#0b1517`, accent `#2f9e98`, turquoise `#8fe6de`).
- Joueurs : les cinq d'Iloh Khurdan. Personnages : Unegen (Nono) et Hokkyoku (Jynette), d'autres viendront. MJ de départ : Nono et Jynette.
- Retirés d'Iloh : carte, chasse, chasses de groupe, potions, logistique, shagaï, phases de lune, nuits chaudes et tout ce qui est intime.
- Projet Firebase pas encore créé : `firebase-config.js` et `VAPID_PUBLIC` (`sync.js`) sont vides. **Ne jamais y mettre ceux d'une autre appli.**
- Liste des noms fixe (demande de Nono) : `renderNav` ne la fait jamais défiler, seul le joueur la déplace. Test : `node dev/tests/menu-fixe.js`.
- Accueil : le bandeau ne montre que les titres des actualités ; l'aspect journal est réservé à la page « Actualités ». Une actualité reste en ligne jusqu'à son archivage. Seules animations du fond : lueurs et lucioles.

## Contrats de chasse d'Unegen (`ct…` et `CT_…` dans `dev/apercu.html`)
- 0 à 3 contrats par semaine (du lundi 5 h), tirés de la date seule : même tirage sur tous les appareils, sans service. **Changer zones, autorités, bestiaire ou barèmes change les offres en cours**, jamais un contrat accepté (recopié en entier dans `shared/contrats`).
- Seul le joueur d'Unegen répond aux offres : fenêtre à l'ouverture de sa fiche, onglet « Contrats ». Les compagnons peuvent être tous les personnages.
- 1 gil vaut 1 yen. Rangs D et C ouverts au départ, les suivants par la réputation (`CT_JALONS`). SS et SSS toujours en groupe.
- `CT_ZONES` : autorités par zone, liste écrite par Nono ; le Clan Centurio peut émettre partout (`CT_PARTOUT`). `CT_CIBLES` : vrais monstres du jeu, noms français officiels.
- Un contrat accepté apparaît au calendrier, du début au terme.
- « Yak T'el » s'écrit comme dans le jeu ; Journée RP écrit « Yak'Tel » : à convertir à la recopie.

## Fiches
- Même modèle que Fiches RP et Iloh Khurdan. Bonus des fiches de jeu : code commun (`REGLE`), à modifier partout à la fois.
- Icônes : `FP_SVG` et `FP_ICONS`. Ne jamais renommer une clé, elle est enregistrée dans les fiches.
- Les fiches du site Fiches RP font foi pour le lore ; ne pas les modifier sans demande de Nono.

## Règles
- Répondre en français, simplement, une étape à la fois. Accorder les textes au genre du personnage (`isFem`).
- **Rien d'intime ne quitte Journée RP.** Aucun secret dans le dépôt, qui est public : clés, webhooks, adresses e-mail.
- Sauvegarder avant toute modification sensible. Pas de `npm audit fix` automatique. Ne pas toucher au dépôt `le-grand-bazar`.
- Sur le VPS, ne jamais arrêter ni casser `quiz-bot` et `journee-rp` ; ne redémarrer que le service concerné.
- `git pull --rebase` avant de modifier et avant de pousser. Tester à 420 et 1280 px : aucune erreur, pas de débordement, pas de saut de page.
- La journée RP commence à 5 h (`rpDay`).
