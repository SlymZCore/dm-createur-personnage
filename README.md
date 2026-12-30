# Death March - Créateur de personnage

## Installation

Dans **Modules additionnels → Installer un module**, coller l'URL du manifeste :

```text
https://github.com/SlymZCore/dm-createur-personnage/releases/latest/download/module.json
```

1. Dans Foundry, reviens à l'écran de configuration (ou redémarre) pour qu'il détecte le module.
2. Dans le monde : Paramètres > Gestion des modules, active « Death March - Créateur de personnage ».
3. Onglet Acteurs : bouton « Créer un personnage ». En macro : `game.modules.get("dm-createur-personnage").api.open()`

## Utilisation
- La méthode des caractéristiques et celle des compétences sont demandées à chaque personnage.
- « Tout tirer au hasard » remplit la fiche entière. « Compléter au hasard » garde tes choix et tire le reste.
- Chaque choix a aussi son propre dé.
- Rien n'est créé avant « Créer la fiche ».

## Règles appliquées
- Caractéristiques (LdB p. 47) : 9d10 en relançant les 1 et 2, ou 60 / 70 / 75 / 80 points. PNJ ordinaire : 30 points, sans Chance (Seigneurs & Fiefs p. 4). Total libre en règle maison.
- Compétences (p. 49) : 44 points de profession, 1 rang minimum partout, puis INT + RÉF points dans les autres compétences. Maximum 6 avant bonus. Les compétences difficiles coûtent 2 points par rang (réglable).
- Sorceleur : race et profession vont ensemble. Mage, Prêtre, Druide et Sorcière : humains et elfes seulement.
- Répartition automatique : les deux caractéristiques clés du métier reçoivent toujours les meilleures valeurs.
- Origine, parcours de vie, argent, objets de métier et magie de départ suivent les tables du livre.

## Interprétations à connaître
- Un sorceleur suit son propre parcours (p. 25) : son origine lui donne sa langue, pas le +1 de compétence.
- Le livre ne donne pas d'argent de départ au Druide : le module reprend celui du Prêtre (2d6 x 75).
- Charrette, mule et cheval ne pèsent rien sur la fiche, sinon le système les compte comme portés.
- Les armes, armures, sorts et formules sont copiés depuis les objets du monde ou ses compendiums. Ce qui manque devient un objet simple.
- Certains effets sont décrits sans être automatisés (malédictions, dépendances, faveurs, immunité au charme…).

## Extensions
Un autre module peut ajouter sa race et sa profession, avec leurs tables. Il déclare `"flags": { "dm-createur-personnage": { "extension": "scripts/mon-extension.mjs" } }` et exporte `register({ RACES, PROFESSIONS })`. Voir `scripts/extensions.mjs`. « Death March - Vampire supérieur » s'en sert.

## Réglages (MJ)
- Contenu des suppléments : Halfelin, Noble, Druide, Sorcière (création maison).
- Compétences difficiles à 2 points par rang.
- Les joueurs peuvent créer leur personnage : passe par un MJ connecté, le joueur devient propriétaire de la fiche.

Tests : `node --test tests/regles.test.mjs`
