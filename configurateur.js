// configurateur.js : tout ce qu'on clique. Les choix de la salle de bain, l'ébauche de soumission,
// les projets types, l'avant et après, et le formulaire en étapes.
// Lit les réglages (reglages.js) et appelle Salle3d (salle3d.js).

const choix = Object.assign({}, CHOIX_DEPART);
window.cotesDemandees = false;   // lu par defilement.js

function trouver(liste, cle) { return liste.find(function (e) { return e.cle === cle; }); }

// ---------------------------------------------------------------
// LES CHOIX : une rangée de boutons par question. Cliquer refait la pièce et l'ébauche.
// ---------------------------------------------------------------
const QUESTIONS = [
  { cle: 'taille', titre: 'La pièce', liste: TAILLES, detail: function (e) { return 'environ ' + e.piCarres + ' pi²'; } },
  { cle: 'bain', titre: 'Douche ou bain', liste: BAINS, detail: function (e) { return e.detail; } },
  { cle: 'ceramique', titre: 'La céramique', liste: CERAMIQUES, detail: function (e) { return e.format; } },
  { cle: 'vanite', titre: 'La vanité', liste: VANITES, detail: function (e) { return e.colonnes ? 'avec colonnes' : 'flottante'; } },
  { cle: 'robinet', titre: 'La robinetterie', liste: ROBINETTERIES, detail: null },
  { cle: 'plomberie', titre: 'La plomberie', liste: PLOMBERIES, detail: function (e) { return e.detail; } }
];

function dessinerChoix() {
  const zone = document.getElementById('co-questions');
  const onglets = document.getElementById('co-onglets');
  QUESTIONS.forEach(function (q, n) {
    // L'onglet (utilisé sur téléphone, où une seule question s'affiche à la fois).
    const onglet = document.createElement('button');
    onglet.textContent = q.titre;
    onglet.dataset.question = q.cle;
    onglet.addEventListener('click', function () { ouvrirQuestion(q.cle); });
    onglets.appendChild(onglet);

    const bloc = document.createElement('fieldset');
    bloc.className = 'co-question';
    bloc.dataset.question = q.cle;
    bloc.innerHTML = '<legend>' + q.titre + '</legend><div class="co-options"></div>';
    q.liste.forEach(function (e) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'co-option';
      b.dataset.valeur = e.cle;
      const pastille = q.cle === 'robinet' ? '<i style="background:' + e.couleur + '"></i>' : '';
      const sous = q.detail ? '<small>' + q.detail(e) + '</small>' : '';
      b.innerHTML = pastille + '<span>' + e.nom + sous + '</span>';
      b.addEventListener('click', function () { changer(q.cle, e.cle); });
      bloc.querySelector('.co-options').appendChild(b);
    });
    zone.appendChild(bloc);
  });
  ouvrirQuestion('taille');
}

function ouvrirQuestion(cle) {
  document.querySelectorAll('.co-question').forEach(function (b) { b.classList.toggle('ouverte', b.dataset.question === cle); });
  document.querySelectorAll('#co-onglets button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.question === cle); });
}

function changer(cle, valeur) {
  choix[cle] = valeur;
  // Le bain autoportant demande une grande pièce : on l'agrandit et on le dit.
  const note = document.getElementById('co-note');
  note.textContent = '';
  if (choix.bain === 'autoportant' && choix.taille !== 'grande') {
    choix.taille = 'grande';
    note.textContent = 'Le bain autoportant demande une grande pièce : on l\'a agrandie.';
  }
  appliquerChoix();
}

function appliquerChoix() {
  document.querySelectorAll('.co-question').forEach(function (bloc) {
    bloc.querySelectorAll('.co-option').forEach(function (b) { b.setAttribute('aria-pressed', choix[bloc.dataset.question] === b.dataset.valeur); });
  });
  document.getElementById('co-miroir').setAttribute('aria-pressed', choix.miroir);
  document.getElementById('co-miroir').querySelector('b').textContent = choix.miroir ? 'Oui' : 'Non';
  Salle3d.construire(choix);
  ecrireSoumission();
}

// ---------------------------------------------------------------
// L'ÉBAUCHE DE SOUMISSION : les postes, et les cinq choix qui font varier le prix (d'après la page Prix de MKCLM)
// ---------------------------------------------------------------
function ecrireSoumission() {
  const taille = trouver(TAILLES, choix.taille);
  const bain = trouver(BAINS, choix.bain);
  const ceramique = trouver(CERAMIQUES, choix.ceramique);
  const vanite = trouver(VANITES, choix.vanite);
  const robinet = trouver(ROBINETTERIES, choix.robinet);
  const garder = choix.plomberie === 'garder';

  const postes = [
    ['Protection des lieux', 'Planchers et meubles protégés, chantier nettoyé chaque jour.'],
    ['Plomberie', garder ? 'Emplacements conservés : douche, toilette et vanité restent en place.' : 'Plomberie déplacée par un maître plombier licencié, coordonnée par MKCLM.'],
    ['Étanchéité', 'Membrane dans la zone mouillée, vérifiée et photographiée avant de fermer les murs.'],
    ['Céramique au sol et aux murs', ceramique.nom + ', ' + ceramique.format + ', posée avec système de nivellement.'],
    [bain.nom, bain.detail + (choix.bain === 'bain-douche' ? '.' : ', mitigeur et pomme de douche de plafond.')],
    ['Vanité et finitions', 'Vanité ' + vanite.nom.toLowerCase() + (vanite.colonnes ? ' avec colonnes' : '') + ', miroir ' + (choix.miroir ? 'rétroéclairé' : 'simple') + ', robinetterie ' + robinet.nom.toLowerCase() + '.'],
    ['Inspection finale avec vous', 'Garantie écrite d\'un an sur la main-d\'œuvre.']
  ];
  document.getElementById('so-postes').innerHTML = postes.map(function (p, n) {
    return '<li><span class="so-num">' + String(n + 1).padStart(2, '0') + '</span><div><strong>' + p[0] + '</strong><p>' + p[1] + '</p></div><span class="so-ecrit">écrit</span></li>';
  }).join('');
  document.getElementById('so-piece').textContent = 'Pièce ' + taille.nom.toLowerCase() + ', environ ' + taille.piCarres + ' pi²';

  const variables = [
    ['La taille de la pièce', 'Votre choix : ' + taille.nom.toLowerCase() + ', environ ' + taille.piCarres + ' pi².'],
    ['Le déplacement de la plomberie', garder ? 'Vous gardez les emplacements : on évite d\'ouvrir les planchers et les murs.' : 'Vous déplacez la plomberie : on ouvre les planchers et les murs.'],
    ['Le format et le type de céramique', 'Votre choix : ' + ceramique.nom.toLowerCase() + ', ' + ceramique.format + '.'],
    ['La gamme des équipements', bain.nom + ', vanité ' + vanite.nom.toLowerCase() + ', robinetterie ' + robinet.nom.toLowerCase() + '.'],
    ['Les imprévus derrière les murs', 'Vus à l\'ouverture. Tout changement est approuvé par écrit avant d\'être fait.']
  ];
  document.getElementById('so-variables').innerHTML = variables.map(function (v) {
    return '<li><strong>' + v[0] + '</strong><span>' + v[1] + '</span></li>';
  }).join('');
}

// ---------------------------------------------------------------
// LA MAQUETTE : glisser pour tourner, vues, cotes
// ---------------------------------------------------------------
function brancherMaquette() {
  const scene = document.getElementById('co-scene');
  let dernierX = null;
  scene.addEventListener('pointerdown', function (e) { dernierX = e.clientX; scene.setPointerCapture(e.pointerId); });
  scene.addEventListener('pointermove', function (e) {
    if (dernierX === null) return;
    Salle3d.tourner(e.clientX - dernierX);
    dernierX = e.clientX;
  });
  scene.addEventListener('pointerup', function () { dernierX = null; });
  document.getElementById('co-cotes').addEventListener('click', function (e) {
    window.cotesDemandees = !window.cotesDemandees;
    e.currentTarget.setAttribute('aria-pressed', window.cotesDemandees);
    window.dispatchEvent(new Event('scroll'));
  });
  document.getElementById('co-miroir').addEventListener('click', function () { choix.miroir = !choix.miroir; appliquerChoix(); });
}

// ---------------------------------------------------------------
// LES PROJETS TYPES : « Essayer en 3D » charge le projet dans le configurateur.
// ---------------------------------------------------------------
function dessinerProjets() {
  const grille = document.getElementById('re-cartes');
  PROJETS_TYPES.forEach(function (projet) {
    const carte = document.createElement('article');
    carte.className = 're-carte';
    carte.innerHTML =
      '<img src="images/' + projet.photo + '.webp" alt="' + projet.titre + ', réalisation de MKCLM" loading="lazy">' +
      '<div><h3>' + projet.titre + '</h3><p>' + projet.phrase + '</p>' +
      '<p class="re-etiquettes">' + projet.etiquettes.map(function (e) { return '<span>' + e + '</span>'; }).join('') + '</p>' +
      '<button class="bouton discret">Essayer en 3D</button></div>';
    carte.querySelector('button').addEventListener('click', function () {
      Object.assign(choix, projet.choix);
      document.getElementById('co-note').textContent = 'Projet chargé : ' + projet.titre.toLowerCase() + '.';
      appliquerChoix();
      document.getElementById('configurer').scrollIntoView({ behavior: 'smooth' });
    });
    grille.appendChild(carte);
  });
}

// ---------------------------------------------------------------
// AVANT ET APRÈS : le curseur découvre la photo finie par-dessus la photo de pose.
// ---------------------------------------------------------------
function brancherAvantApres() {
  const curseur = document.getElementById('aa-curseur');
  const apres = document.getElementById('aa-apres');
  function suivre() { apres.style.clipPath = 'inset(0 ' + (100 - curseur.value) + '% 0 0)'; document.getElementById('aa-ligne').style.left = curseur.value + '%'; }
  curseur.addEventListener('input', suivre);
  suivre();
}

// ---------------------------------------------------------------
// LE FORMULAIRE EN ÉTAPES : qualifier d'abord, les coordonnées ensuite.
// ---------------------------------------------------------------
let etapeForm = 0;
const reponses = {};
function ouvrirFormulaire() {
  const taille = trouver(TAILLES, choix.taille), bain = trouver(BAINS, choix.bain), ceramique = trouver(CERAMIQUES, choix.ceramique);
  document.getElementById('fo-resume').textContent = 'Salle de bain ' + taille.nom.toLowerCase() + ' (environ ' + taille.piCarres + ' pi²), ' + bain.nom.toLowerCase() + ', céramique ' + ceramique.nom.toLowerCase() + ' ' + ceramique.format + '.';
  etapeForm = 0;
  montrerEtape();
  document.getElementById('formulaire').showModal();
}

function montrerEtape() {
  const etapes = document.querySelectorAll('.fo-etape');
  etapes.forEach(function (e, n) { e.hidden = n !== etapeForm; });
  document.getElementById('fo-compte').textContent = etapeForm < 4 ? 'Étape ' + (etapeForm + 1) + ' sur 4' : '';
  document.getElementById('fo-retour').hidden = etapeForm === 0 || etapeForm === 4;
}

function brancherFormulaire() {
  document.querySelectorAll('[data-ouvrir-formulaire]').forEach(function (b) { b.addEventListener('click', ouvrirFormulaire); });
  document.getElementById('fo-fermer').addEventListener('click', function () { document.getElementById('formulaire').close(); });
  document.getElementById('fo-retour').addEventListener('click', function () { etapeForm--; montrerEtape(); });
  // Les tuiles de réponse : un clic répond et passe à l'étape suivante.
  document.querySelectorAll('.fo-tuiles').forEach(function (groupe) {
    groupe.querySelectorAll('button').forEach(function (b) {
      b.addEventListener('click', function () {
        reponses[groupe.dataset.question] = b.textContent;
        groupe.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        etapeForm++;
        montrerEtape();
      });
    });
  });
  document.getElementById('fo-coordonnees').addEventListener('submit', function (e) {
    e.preventDefault();
    const prenom = document.getElementById('fo-prenom').value.trim();
    const codePostal = document.getElementById('fo-postal').value.trim().toUpperCase();
    const erreur = document.getElementById('fo-erreur');
    if (!prenom) { erreur.textContent = 'Votre prénom, pour qu\'on sache qui rappeler.'; return; }
    if (!/^[HJ]\d[A-Z] ?\d[A-Z]\d$/.test(codePostal)) {
      erreur.textContent = 'Ce code postal semble hors de Montréal, Laval, de la Rive-Nord et de la Rive-Sud. Vérifiez-le, ou appelez-nous au ' + ENTREPRISE.telephone + '.';
      return;
    }
    erreur.textContent = '';
    document.getElementById('fo-merci-titre').textContent = 'Merci, ' + prenom + '.';
    etapeForm = 4;
    montrerEtape();
  });
}

dessinerChoix();
brancherMaquette();
dessinerProjets();
brancherAvantApres();
brancherFormulaire();
appliquerChoix();
