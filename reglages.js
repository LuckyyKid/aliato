// reglages.js : tout ce qui est propre à MKCLM. Pour un autre client, on change ce fichier et les images.
// Faits repris de mkclmconstruction.ca (18 décembre 2026) : licence, assurances, délais, zones, engagements, variables de prix.
// MKCLM n'affiche aucun prix : le configurateur produit une ébauche de soumission, jamais un montant.

const ENTREPRISE = {
  nom: 'MKCLM Construction',
  telephone: '(514) 638-9215',
  telephoneLien: '+15146389215',
  courriel: 'info@mkclmconstruction.ca',
  rbq: '5852-9470-01',
  zones: ['Montréal', 'Laval', 'Rive-Nord', 'Rive-Sud'],
  delaiReponse: '2 jours ouvrables'
};

// Les tailles de pièce. largeur et profondeur en mètres (pour la 3D) ; piCarres pour l'affichage.
const TAILLES = [
  { cle: 'petite', nom: 'Petite', piCarres: 40, largeur: 2.44, profondeur: 1.52 },
  { cle: 'moyenne', nom: 'Moyenne', piCarres: 60, largeur: 3.05, profondeur: 1.83 },
  { cle: 'grande', nom: 'Grande', piCarres: 90, largeur: 3.66, profondeur: 2.29 }
];

const BAINS = [
  { cle: 'douche', nom: 'Douche vitrée', detail: 'Base en mosaïque et niche encastrée' },
  { cle: 'bain-douche', nom: 'Bain-douche', detail: 'Paroi vitrée sur le bain' },
  { cle: 'autoportant', nom: 'Bain autoportant', detail: 'Et douche vitrée à côté' }
];

// La céramique : couleurs du fond et des veines, taille d'une tuile en mètres.
const CERAMIQUES = [
  { cle: 'marbre', nom: 'Effet marbre', format: '24 × 48 po', fond: '#eeece8', veine: '#9a9a9e', joint: '#d6d4d0', largeur: 0.61, hauteur: 1.22, veines: true, lustre: 0.12 },
  { cle: 'blanc', nom: 'Blanc lustré', format: '12 × 24 po', fond: '#f4f4f2', veine: '#e2e2e0', joint: '#c9c9c6', largeur: 0.305, hauteur: 0.61, veines: false, lustre: 0.08 },
  { cle: 'ardoise', nom: 'Gris ardoise', format: '24 × 24 po', fond: '#5b5d61', veine: '#4a4c50', joint: '#3d3f42', largeur: 0.61, hauteur: 0.61, veines: false, lustre: 0.35 }
];

const VANITES = [
  { cle: 'simple-noyer', nom: 'Simple, noyer', double: false, bois: '#5b3a26', colonnes: false },
  { cle: 'double-blanche', nom: 'Double, blanche', double: true, bois: '#f2f1ee', colonnes: true },
  { cle: 'double-noyer', nom: 'Double, noyer', double: true, bois: '#4a2f20', colonnes: true }
];

const ROBINETTERIES = [
  { cle: 'noir', nom: 'Noir mat', couleur: '#1b1b1d', metal: 0.3, rugosite: 0.55 },
  { cle: 'dore', nom: 'Doré brossé', couleur: '#c9a15a', metal: 1, rugosite: 0.32 },
  { cle: 'chrome', nom: 'Chrome', couleur: '#e6e8ea', metal: 1, rugosite: 0.08 }
];

const PLOMBERIES = [
  { cle: 'garder', nom: 'Garder les emplacements', detail: 'Douche, toilette et vanité restent où elles sont' },
  { cle: 'deplacer', nom: 'Déplacer la plomberie', detail: 'On ouvre planchers et murs pour tout replacer' }
];

// Le choix de départ, et les trois projets types (vrais chantiers de MKCLM, vus sur leur site).
const CHOIX_DEPART = { taille: 'moyenne', bain: 'douche', ceramique: 'marbre', vanite: 'double-blanche', robinet: 'noir', plomberie: 'garder', miroir: true };
const PROJETS_TYPES = [
  { photo: 'bain-autoportant', titre: 'Bain autoportant et céramique grand format', phrase: 'Céramique effet marbre au sol et aux murs, robinet doré sur pied.', etiquettes: ['Bain autoportant', 'Doré'],
    choix: { taille: 'grande', bain: 'autoportant', ceramique: 'marbre', vanite: 'double-blanche', robinet: 'dore', plomberie: 'deplacer', miroir: false } },
  { photo: 'vanite-double-blanche', titre: 'Meuble-lavabo double et colonnes de rangement', phrase: 'Deux lavabos, deux colonnes et un miroir rétroéclairé.', etiquettes: ['Vanité double', 'Miroir rétroéclairé'],
    choix: { taille: 'moyenne', bain: 'douche', ceramique: 'marbre', vanite: 'double-blanche', robinet: 'chrome', plomberie: 'garder', miroir: true } },
  { photo: 'vanite-double-noyer', titre: 'Vanité double en bois foncé', phrase: 'Vanité flottante, colonnes assorties et plancher effet marbre.', etiquettes: ['Vanité double', 'Colonnes'],
    choix: { taille: 'moyenne', bain: 'bain-douche', ceramique: 'marbre', vanite: 'double-noyer', robinet: 'noir', plomberie: 'garder', miroir: false } }
];

