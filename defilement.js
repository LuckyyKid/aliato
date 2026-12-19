// defilement.js : le chef d'orchestre. Il lit où on en est dans la page et dit à la salle 3D où se placer
// et à quel point du chantier elle en est (0 ossature, 4 finie).
// Chaque scène (balise avec data-scene) a une pose « debut » et une pose « fin » ; dans le dernier quart d'une scène,
// la maquette glisse vers la pose de début de la scène suivante.
// Appelle Salle3d (salle3d.js). Lit ETAPES (reglages.js).

// x, y : position en fraction de l'écran (0 = centre). rotY : angle de vue. chantier : de 0 à 4. visible : 0 ou 1.
const BASE = { x: 0, y: 0, echelle: 1, rotY: -0.75, chantier: 4, visible: 1 };
const POSES = {
  accueil:    { debut: { x: 0.2, y: -0.06, echelle: 1.02, rotY: -0.78 }, fin: { x: 0.2, y: -0.04, echelle: 1.05, rotY: -0.62 } },
  chantier:   { debut: { x: 0.16, y: -0.05, echelle: 1.0, rotY: -0.95, chantier: 0 }, fin: { x: 0.16, y: -0.05, echelle: 1.0, rotY: -0.68, chantier: 4 } },
  configurer: { debut: { x: -0.15, y: -0.07, echelle: 1.0, rotY: -0.8 }, fin: { x: -0.15, y: -0.07, echelle: 1.0, rotY: -0.8 } },
  soumission: { debut: { x: 0.24, y: -0.04, echelle: 0.82, rotY: -0.55 }, fin: { x: 0.24, y: -0.04, echelle: 0.82, rotY: -0.85 } },
  fin:        { debut: { x: 0.24, y: -0.6, echelle: 0.6, visible: 0 }, fin: { x: 0.24, y: -0.6, echelle: 0.6, visible: 0 } }
};
// Sur téléphone, la maquette reste centrée et se place en hauteur là où il n'y a pas de texte.
const POSES_TELEPHONE = { accueil: { y: -0.29, echelle: 0.56 }, chantier: { y: 0.13, echelle: 0.6 }, configurer: { y: 0.17, echelle: 0.6 }, soumission: { y: 0.28, echelle: 0.45 } };   // RÉGLAGE
const DEBUT_FONDU = 0.75;   // RÉGLAGE : à partir de quel point d'une scène on glisse vers la suivante

let scenes = [];   // { nom, haut, hauteur, element }, mesurés au chargement et à chaque redimensionnement

function mesurerScenes() {
  scenes = [...document.querySelectorAll('[data-scene]')].map(function (el) {
    return { nom: el.dataset.scene, haut: el.getBoundingClientRect().top + window.scrollY, hauteur: el.offsetHeight, element: el };
  });
}

function douceur(t) { return t * t * (3 - 2 * t); }

function poseDe(nom, moment) {
  const pose = Object.assign({}, BASE, (POSES[nom] || POSES.fin)[moment]);
  if (window.innerWidth < 760 && POSES_TELEPHONE[nom]) {
    pose.x = 0;
    pose.y = POSES_TELEPHONE[nom].y;
    pose.echelle = POSES_TELEPHONE[nom].echelle;
  }
  return pose;
}

function melanger(a, b, t) {
  const r = {};
  Object.keys(BASE).forEach(function (k) { r[k] = a[k] + (b[k] - a[k]) * t; });
  return r;
}

function avancement(scene) {
  const course = Math.max(1, scene.hauteur - window.innerHeight);
  return Math.min(1, Math.max(0, (window.scrollY - scene.haut) / course));
}

function calculer() {
  let i = 0;
  scenes.forEach(function (s, n) { if (window.scrollY + 2 >= s.haut) i = n; });
  const scene = scenes[i];
  const suivante = scenes[i + 1] ? scenes[i + 1].nom : scene.nom;
  const p = avancement(scene);
  let pose;
  if (p < DEBUT_FONDU) pose = melanger(poseDe(scene.nom, 'debut'), poseDe(scene.nom, 'fin'), douceur(p / DEBUT_FONDU));
  else pose = melanger(poseDe(scene.nom, 'fin'), poseDe(suivante, 'debut'), douceur((p - DEBUT_FONDU) / (1 - DEBUT_FONDU)));
  // Le chantier avance en ligne droite avec le défilement, pour rester calé sur l'étape affichée à côté.
  if (scene.nom === 'chantier' && p < DEBUT_FONDU) pose.chantier = 4 * p / DEBUT_FONDU;
  return { pose: pose, scene: scene, p: p };
}

// Le chantier : l'étape en cours s'allume à côté de la maquette.
function effetChantier(p, el) {
  const valeur = Math.min(4, p / DEBUT_FONDU * 4);   // même calcul que la pose du chantier
  const etape = Math.min(3, Math.floor(valeur));
  el.querySelectorAll('.ch-etape').forEach(function (e, n) {
    e.classList.toggle('active', n === etape);
    e.classList.toggle('faite', n < etape);
  });
  el.querySelector('.ch-barre i').style.transform = 'scaleX(' + (valeur / 4).toFixed(3) + ')';
}

function surDefilement() {
  const r = calculer();
  Salle3d.appliquer(r.pose);
  if (r.scene.nom === 'chantier') effetChantier(r.p, r.scene.element);
  // Les cotes ne s'affichent que dans le configurateur, si on les a demandées.
  Salle3d.montrerCotes(r.scene.nom === 'configurer' && window.cotesDemandees === true);
  document.body.classList.toggle('defile', window.scrollY > 40);
}

window.addEventListener('resize', function () { mesurerScenes(); surDefilement(); });
window.addEventListener('scroll', surDefilement, { passive: true });
document.fonts.ready.then(function () { mesurerScenes(); surDefilement(); });
window.addEventListener('load', function () { mesurerScenes(); surDefilement(); });
mesurerScenes();
surDefilement();
