# MKCLM Construction : salle de bain en 3D (méthode Arcline)

Maquette de démonstration réalisée par TDIA. Ce n'est pas le site officiel de MKCLM Construction.
Le site est un outil : le visiteur voit ce qu'il y a derrière les murs, conçoit sa salle de bain en 3D et repart avec une ébauche de soumission poste par poste. Aucun prix n'est inventé : MKCLM établit son prix après la visite.

## Voir la page
La page doit être servie par un serveur :

```
python3 -m http.server 8000
```

puis ouvrir http://localhost:8000. Sur Vercel ou Netlify : importer le dépôt, aucun réglage de build (site statique).

## Où trouver quoi
| Fichier | Rôle |
|---|---|
| `index.html` | Les sections de la page, dans l'ordre, et tout le texte |
| `styles.css` | L'apparence ; couleurs et tailles en haut du fichier |
| `reglages.js` | Tout ce qui est propre au client : coordonnées, tailles de pièce, choix (bain, céramique, vanité, robinetterie, plomberie), projets types |
| `salle3d.js` | La salle de bain 3D : murs par couches (ossature, membrane, céramique tuile par tuile), équipements, cotes en mm |
| `defilement.js` | Le chef d'orchestre : la pose de la maquette et l'avancement du chantier selon le défilement |
| `configurateur.js` | Les clics : choix, ébauche de soumission, projets types, avant et après, formulaire en étapes |
| `lib/` | three.js r147 (la bibliothèque 3D) |
| `images/`, `polices/` | Les photos et le logo de MKCLM, les polices Archivo, Newsreader et Azeret Mono |

Trajet d'un clic : un choix dans `configurateur.js` appelle `Salle3d.construire(choix)`, qui refait la pièce, puis `ecrireSoumission()` réécrit l'ébauche.

## Pour un autre client
Changer `reglages.js`, les images et les couleurs en haut de `styles.css`. Le reste du code ne bouge pas.
