# Labo Quest

Jeu de chimie pour la première spécialité : « Constitution et transformations de la matière ».
Tout tient dans `index.html`, sans installation, sans bibliothèque et sans appel réseau.

## Jouer

1. Ouvre `index.html` dans un navigateur récent, sur téléphone ou ordinateur.
2. Rallume les 7 étages : 5 niveaux et 1 boss par étage, puis le boss final.
3. Déplace les objets en les faisant glisser, ou touche l'objet puis sa destination.
4. Pour les calculs, tape directement l'opération : `5,85 ÷ 58,5` se calcule tout seul. Le clavier de l'ordinateur marche aussi.

- **Vies :** 3 par niveau. Une erreur en coûte une, montre le raisonnement, puis propose un nouvel énoncé.
- **Étoiles :** 1 si le niveau est terminé ; 2 avec une erreur au plus ; 3 sans erreur, sans indice et dans le temps prévu.
- **Révision :** les compétences les plus faibles d'abord, avec un retour après 1, 3, 7 puis 14 jours.
- **Enseignant :** Réglages > « Ouvrir tous les niveaux ».

La progression reste dans le navigateur (`localStorage`). Le jeu fonctionne aussi sans, mais elle est alors perdue à la fermeture.

## Organisation du code

| Module | Contenu |
|---|---|
| 1. `Outils`, `Chimie` | nombres à la française, masses molaires, couples, équations |
| 2. `Dessins` | schémas SVG (Scalable Vector Graphics, dessins vectoriels) |
| 3. `PIEGES`, `Verif`, `Gen` | erreurs typiques, corrections, générateurs d'énoncés |
| 4. `MONDES`, `FINAL` | liste des niveaux |
| 5. `Moteur` | sauvegarde, maîtrise, étoiles, révision |
| 6. `Mecaniques`, `COURS`, `Interface` | jeux, rappel de cours, écrans |
| 7. `Tests` | banc de tests |

## Modifier ou ajouter un niveau

Dans `MONDES`, chaque niveau est une ligne :

```js
{ nom: "Conversions express", sec: 75, eps: [G.conversion, G.conversion, G.nCV] },
```

- `sec` : temps à ne pas dépasser pour la troisième étoile, en secondes.
- `eps` : générateurs d'épreuves. Pour passer un paramètre : `() => G.beer("C")`.

Pour modifier un niveau, change sa ligne. L'interface et le banc de tests attendent 5 niveaux et 1 boss par monde. Pour en ajouter un sixième, adapte aussi `n === 5`, `i === 5` et le total `18` dans `Interface`, ainsi que `m.niveaux.length === 6` dans `Tests`.

## Ajouter un couple

1. Ajoute une ligne dans `COUPLES`, l'oxydant en premier :

```js
{ id: "Pb", ox: "Pb²⁺", red: "Pb", vuOx: "incolore", vuRed: "métal gris", tOx: INCOLORE, tRed: "#7d838a" },
```

2. Si l'élément est nouveau, ajoute-le dans `MASSES` et dans `ELEMENTS`.
3. Pour le faire apparaître en jeu, ajoute son `id` là où il doit servir : `demiEquation([...])`, `PAIRES_BILAN`, `PAIRES_DUEL` ou `PILES`. Pour une pile, complète aussi `NOM` et la couleur du métal dans `Dessins.pile`.

La demi-équation est calculée automatiquement et le couple apparaît dans le rappel de cours. Les formules avec parenthèses, comme Ca(OH)₂, ne sont pas reconnues.

## Vérifier

Ouvre `index.html#tests`, ou Réglages > « Banc de tests ». Lance-le après chaque modification : tout doit être juste.

En ligne de commande, avec Node.js :

- `node tests/noyau.js` : le même banc de tests, sans navigateur.
- `M=6 W=390 node tests/parcours.js` : un robot joue l'étage 7 à 390 px de large (Playwright requis). `M` liste les étages, numérotés de 0 à 6 ; `PART=fin` teste le boss final, la révision et les réglages.
- `node tests/appui.js` : boutons − et +, au doigt, à la souris et au clavier.
