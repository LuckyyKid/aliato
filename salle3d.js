// salle3d.js : la salle de bain de MKCLM en 3D, coupée pour qu'on voie l'intérieur (mur du fond, mur de gauche, plancher).
// La pièce se construit par couches selon « chantier » (de 0 à 4) :
//   0 ossature et isolant, 1 panneaux et membrane d'étanchéité, 2 à 3 céramique tuile par tuile avec croisillons, 3 à 4 équipements.
// Une seule toile fixe derrière toute la page. defilement.js donne la pose ; configurateur.js donne les choix.
// Fonctions offertes : Salle3d.construire(choix), Salle3d.appliquer(pose), Salle3d.montrerCotes(oui), Salle3d.tourner(dx)
// Lit TAILLES, BAINS, CERAMIQUES, VANITES, ROBINETTERIES (reglages.js).

const Salle3d = (function () {
  const toile = document.getElementById('scene3d');
  const rendu = new THREE.WebGLRenderer({ canvas: toile, alpha: true, antialias: true });
  const TELEPHONE = window.innerWidth < 760;
  rendu.setPixelRatio(Math.min(window.devicePixelRatio, TELEPHONE ? 1.5 : 1.75));   // RÉGLAGE : netteté maximale
  rendu.outputEncoding = THREE.sRGBEncoding;
  rendu.toneMapping = THREE.ACESFilmicToneMapping;
  rendu.toneMappingExposure = 0.86;   // RÉGLAGE : plus bas = plus contrasté
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  camera.position.set(0, 3.4, 10);
  camera.lookAt(0, 0.6, 0);

  // Les reflets (céramique lustrée, chrome, miroir) viennent d'une pièce virtuelle.
  const generateur = new THREE.PMREMGenerator(rendu);
  scene.environment = generateur.fromScene(new THREE.RoomEnvironment(), 0.04).texture;

  // Une lumière chaude qui entre par l'avant droit, avec des ombres douces, et un peu de lumière froide de remplissage.
  const soleil = new THREE.DirectionalLight(0xfff1de, 2.3);
  soleil.position.set(-1.5, 6.5, 6.5);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(TELEPHONE ? 1024 : 2048, TELEPHONE ? 1024 : 2048);
  soleil.shadow.camera.left = -4; soleil.shadow.camera.right = 4;
  soleil.shadow.camera.top = 4; soleil.shadow.camera.bottom = -4;
  soleil.shadow.bias = -0.0004;
  soleil.shadow.radius = 4;
  scene.add(soleil);
  scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x2a2622, 0.18));

  // pivot : la position à l'écran ; maquette : la rotation ; piece : le contenu, refait à chaque choix.
  const pivot = new THREE.Group();
  const maquette = new THREE.Group();
  pivot.add(maquette);
  scene.add(pivot);
  let piece = null;

  const HAUTEUR = 2.44;        // hauteur des murs : 8 pieds
  const EPAISSEUR = 0.14;      // épaisseur du mur (montants de 2 × 4, panneaux, céramique)

  // ---------------------------------------------------------------
  // LES TEXTURES, dessinées dans des toiles (aucune image à télécharger)
  // ---------------------------------------------------------------
  function toileTexture(taille, dessiner) {
    const c = document.createElement('canvas');
    c.width = c.height = taille;
    dessiner(c.getContext('2d'), taille);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  // Une grande dalle de céramique : chaque tuile en prend un morceau, donc les veines continuent d'une tuile à l'autre.
  const dalles = {};
  function dalle(ceramique) {
    if (dalles[ceramique.cle]) return dalles[ceramique.cle];
    const t = toileTexture(TELEPHONE ? 1024 : 2048, function (ctx, taille) {
      ctx.fillStyle = ceramique.fond;
      ctx.fillRect(0, 0, taille, taille);
      // Un léger nuage de teinte, pour que la surface ne soit pas plate.
      for (let i = 0; i < 40; i++) {
        const g = ctx.createRadialGradient(Math.random() * taille, Math.random() * taille, 0, Math.random() * taille, Math.random() * taille, taille * 0.3);
        g.addColorStop(0, ceramique.veine + '14');
        g.addColorStop(1, ceramique.veine + '00');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, taille, taille);
      }
      if (ceramique.veines) {
        // Les veines du marbre : de longues lignes douces qui traversent la dalle en biais.
        const echelle = taille / 2048;
        for (let i = 0; i < 34; i++) {
          let x = Math.random() * taille, y = -50;
          const pente = 0.4 + Math.random() * 0.9;
          const grosse = i < 7;   // quelques grandes veines, beaucoup de fines
          ctx.strokeStyle = grosse ? '#8a8b90' : ceramique.veine;
          ctx.globalAlpha = grosse ? 0.55 + Math.random() * 0.3 : 0.3 + Math.random() * 0.4;
          ctx.lineWidth = (grosse ? 5 + Math.random() * 12 : 1.2 + Math.random() * 3) * echelle;
          ctx.filter = 'blur(' + ((grosse ? 3 : 0.8) * echelle) + 'px)';
          ctx.beginPath();
          ctx.moveTo(x, y);
          while (y < taille + 50) {
            x += ((Math.random() - 0.5) * 60 + 20 * pente) * echelle;
            y += (30 + Math.random() * 50) * echelle;
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
        ctx.filter = 'none';
        ctx.globalAlpha = 1;
      } else {
        // Un grain fin pour le blanc et l'ardoise.
        for (let i = 0; i < 9000; i++) {
          ctx.fillStyle = Math.random() < 0.5 ? ceramique.veine : ceramique.fond;
          ctx.globalAlpha = 0.25;
          ctx.fillRect(Math.random() * taille, Math.random() * taille, 2, 2);
        }
        ctx.globalAlpha = 1;
      }
    });
    dalles[ceramique.cle] = t;
    return t;
  }

  // La mosaïque hexagonale noire du fond de douche (comme sur leur photo de douche noire et blanche).
  const mosaique = toileTexture(512, function (ctx, taille) {
    ctx.fillStyle = '#c8c8c6';
    ctx.fillRect(0, 0, taille, taille);
    const r = 16;
    for (let rang = -1; rang < taille / (r * 1.5) + 1; rang++) {
      for (let col = -1; col < taille / (r * 1.732) + 1; col++) {
        const cx = col * r * 1.732 + (rang % 2 ? r * 0.866 : 0);
        const cy = rang * r * 1.5;
        ctx.fillStyle = Math.random() < 0.08 ? '#2a2b2e' : '#1e1f22';
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + k * Math.PI / 3;
          ctx.lineTo(cx + Math.cos(a) * (r - 1.5), cy + Math.sin(a) * (r - 1.5));
        }
        ctx.fill();
      }
    }
  });
  mosaique.wrapS = mosaique.wrapT = THREE.RepeatWrapping;

  // Le contreplaqué du sous-plancher et le bois des montants.
  const contreplaque = toileTexture(256, function (ctx, taille) {
    ctx.fillStyle = '#c9a77c';
    ctx.fillRect(0, 0, taille, taille);
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = 'rgba(120,80,40,' + (0.05 + Math.random() * 0.12) + ')';
      ctx.lineWidth = 1 + Math.random() * 3;
      const y = Math.random() * taille;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.bezierCurveTo(taille * 0.3, y + 8, taille * 0.6, y - 8, taille, y + 4); ctx.stroke();
    }
  });
  contreplaque.wrapS = contreplaque.wrapT = THREE.RepeatWrapping;

  // ---------------------------------------------------------------
  // LES MATIÈRES (réglées à un seul endroit)
  // ---------------------------------------------------------------
  function couleur(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
  const M = {
    montant: new THREE.MeshStandardMaterial({ color: couleur('#d7b98d'), roughness: 0.85 }),
    isolant: new THREE.MeshStandardMaterial({ color: couleur('#f0a7b4'), roughness: 1 }),
    panneau: new THREE.MeshStandardMaterial({ color: couleur('#b9bdb8'), roughness: 0.95 }),
    membrane: new THREE.MeshStandardMaterial({ color: couleur('#ef7d22'), roughness: 0.7 }),
    croisillon: new THREE.MeshStandardMaterial({ color: couleur('#ff8a1f'), roughness: 0.5 }),
    coupe: new THREE.MeshStandardMaterial({ color: couleur('#24282e'), roughness: 0.9 }),
    sousPlancher: new THREE.MeshStandardMaterial({ map: contreplaque, roughness: 0.9 }),
    porcelaine: new THREE.MeshPhysicalMaterial({ color: couleur('#fbfbfa'), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }),
    comptoir: new THREE.MeshPhysicalMaterial({ color: couleur('#f6f5f2'), roughness: 0.25, clearcoat: 0.6 }),
    verre: new THREE.MeshPhysicalMaterial({ color: couleur('#d6eef2'), metalness: 0, roughness: 0.05, transmission: 0.92, thickness: 0.02, ior: 1.5, transparent: true, opacity: 0.55, clearcoat: 1 }),
    miroir: new THREE.MeshStandardMaterial({ color: couleur('#c9d3da'), metalness: 0.9, roughness: 0.12 }),
    lueur: new THREE.MeshBasicMaterial({ color: 0xfff6e6 }),
    ciel: new THREE.MeshBasicMaterial({ color: couleur('#cfe3f3') }),
    cadre: new THREE.MeshStandardMaterial({ color: couleur('#f3f3f1'), roughness: 0.5 }),
    mosaique: new THREE.MeshStandardMaterial({ map: mosaique, roughness: 0.35 }),
    creux: new THREE.MeshStandardMaterial({ color: couleur('#e9e8e4'), roughness: 0.3 })
  };

  // ---------------------------------------------------------------
  // CONSTRUIRE LA PIÈCE à partir des choix
  // ---------------------------------------------------------------
  // Chaque élément qui apparaît pendant le chantier est noté ici avec son moment d'apparition.
  // { objet, debut, depart } : l'objet arrive entre debut et debut + 0,12, depuis le décalage « depart ».
  let animes = [];
  let croisillons = [];
  let cotes = [];          // { a, b, texte } pour les étiquettes HTML des cotes
  let mesures = { largeur: 3, profondeur: 2 };

  function boite(l, h, p, matiere, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), matiere);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  // Ajoute un objet qui « arrive » au moment « debut » du chantier, en glissant depuis « depart ».
  function animer(objet, debut, depart) {
    objet.userData.place = objet.position.clone();
    animes.push({ objet: objet, debut: debut, depart: depart || new THREE.Vector3(0, 0.25, 0) });
    return objet;
  }

  // Un mur complet, dans son propre repère : x le long du mur (de 0 à longueur), y vers le haut, z vers l'intérieur de la pièce.
  // trous : rectangles { x1, x2, y1, y2 } où on ne pose pas de céramique (fenêtre).
  function construireMur(longueur, ceramique, zoneHumide, trous, ordreTuiles) {
    const mur = new THREE.Group();
    // 1. L'ossature : montants aux 16 pouces (40,6 cm), lisses en haut et en bas, isolant rose entre les montants.
    const ossature = new THREE.Group();
    const nbMontants = Math.floor(longueur / 0.406) + 1;
    for (let i = 0; i < nbMontants; i++) {
      const x = Math.min(longueur - 0.02, i * 0.406 + 0.02);
      ossature.add(boite(0.038, HAUTEUR, 0.089, M.montant, x, HAUTEUR / 2, -0.07));
      if (i < nbMontants - 1) {
        const isolant = boite(0.36, HAUTEUR - 0.1, 0.07, M.isolant, x + 0.203, HAUTEUR / 2, -0.08);
        isolant.castShadow = false;
        ossature.add(isolant);
      }
    }
    ossature.add(boite(longueur, 0.038, 0.089, M.montant, longueur / 2, 0.019, -0.07));
    ossature.add(boite(longueur, 0.038, 0.089, M.montant, longueur / 2, HAUTEUR - 0.019, -0.07));
    mur.add(ossature);

    // 2. Les panneaux (ciment ou gypse), qui deviennent la couleur des joints une fois la céramique posée.
    const panneau = boite(longueur, HAUTEUR, 0.012, M.panneau, longueur / 2, HAUTEUR / 2, -0.02);
    panneau.castShadow = false;
    mur.add(animer(panneau, 0.55, new THREE.Vector3(0, 0, 0.5)));
    // La membrane d'étanchéité orange, seulement dans la zone mouillée.
    if (zoneHumide) {
      const membrane = boite(zoneHumide.x2 - zoneHumide.x1, zoneHumide.hauteur, 0.004, M.membrane, (zoneHumide.x1 + zoneHumide.x2) / 2, zoneHumide.hauteur / 2, -0.011);
      membrane.castShadow = false;
      mur.add(animer(membrane, 1.1, new THREE.Vector3(0, 0, 0.3)));
    }

    // 3. La céramique, tuile par tuile, en rangées décalées d'une demi-tuile, avec les croisillons aux coins.
    const texture = dalle(ceramique);
    const matiere = new THREE.MeshPhysicalMaterial({ map: texture, roughness: ceramique.lustre, clearcoat: 0.5, clearcoatRoughness: 0.1 });
    const JOINT = 0.006;
    const matiereJoint = new THREE.MeshStandardMaterial({ color: couleur(ceramique.joint), roughness: 0.9 });
    const rangs = Math.ceil(HAUTEUR / ceramique.hauteur);
    const tuiles = [];
    for (let r = 0; r < rangs; r++) {
      const decalage = (r % 2) * ceramique.largeur / 2;
      for (let x = -decalage; x < longueur; x += ceramique.largeur) {
        const x1 = Math.max(0, x), x2 = Math.min(longueur, x + ceramique.largeur);
        const y1 = r * ceramique.hauteur, y2 = Math.min(HAUTEUR, y1 + ceramique.hauteur);
        if (x2 - x1 < 0.03) continue;
        const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
        const dansUnTrou = trous.some(function (t) { return cx > t.x1 && cx < t.x2 && cy > t.y1 && cy < t.y2; });
        if (dansUnTrou) continue;
        tuiles.push({ x1: x1, x2: x2, y1: y1, y2: y2 });
      }
    }
    tuiles.forEach(function (t, n) {
      const geo = new THREE.PlaneGeometry(t.x2 - t.x1 - JOINT, t.y2 - t.y1 - JOINT);
      // Chaque tuile prend son morceau de la dalle : la dalle fait 2,4 m de côté.
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (t.x1 + uv.getX(i) * (t.x2 - t.x1)) / 2.4, (t.y1 + uv.getY(i) * (t.y2 - t.y1)) / 2.4);
      }
      const tuile = new THREE.Mesh(geo, matiere);
      tuile.position.set((t.x1 + t.x2) / 2, (t.y1 + t.y2) / 2, 0);
      tuile.receiveShadow = true;
      // Le joint : un aplat de la couleur du coulis juste derrière la tuile, qui bouche l'espace entre les tuiles.
      const joint = new THREE.Mesh(new THREE.PlaneGeometry(t.x2 - t.x1, t.y2 - t.y1), matiereJoint);
      joint.position.z = -0.003;
      tuile.add(joint);
      // Les tuiles se posent de bas en haut : moment entre 2 et 2,85 selon leur hauteur et leur ordre.
      const moment = 2 + ordreTuiles + (t.y1 / HAUTEUR) * 0.6 + (n % 7) * 0.006;
      mur.add(animer(tuile, moment, new THREE.Vector3(0, 0, 0.35)));
      // Un croisillon de nivellement au coin bas gauche de chaque tuile (sauf au plancher).
      if (t.y1 > 0.01 && t.x1 > 0.01) {
        const c = boite(0.05, 0.05, 0.03, M.croisillon, t.x1, t.y1, 0.015);
        c.castShadow = false;
        c.userData.moment = moment;
        mur.add(c);
        croisillons.push(c);
      }
    });
    // La coupe du mur sur le dessus (comme un plan d'architecte).
    mur.add(boite(longueur, 0.02, EPAISSEUR, M.coupe, longueur / 2, HAUTEUR + 0.01, -EPAISSEUR / 2 + 0.01));
    return mur;
  }

  function construireRobinet(robinetterie, hauteurBec) {
    const metal = new THREE.MeshStandardMaterial({ color: couleur(robinetterie.couleur), metalness: robinetterie.metal, roughness: robinetterie.rugosite });
    const g = new THREE.Group();
    g.add(boite(0.035, hauteurBec, 0.035, metal, 0, hauteurBec / 2, 0));
    g.add(boite(0.035, 0.035, 0.16, metal, 0, hauteurBec, 0.07));
    g.add(boite(0.02, 0.06, 0.02, metal, 0.05, hauteurBec * 0.4, 0));
    return { groupe: g, metal: metal };
  }

  function construire(choix) {
    // On jette l'ancienne pièce (et sa mémoire graphique).
    if (piece) {
      maquette.remove(piece);
      piece.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
    }
    animes = [];
    croisillons = [];
    cotes = [];
    piece = new THREE.Group();
    maquette.add(piece);

    const taille = TAILLES.find(function (t) { return t.cle === choix.taille; });
    const ceramique = CERAMIQUES.find(function (c) { return c.cle === choix.ceramique; });
    const vanite = VANITES.find(function (v) { return v.cle === choix.vanite; });
    const robinetterie = ROBINETTERIES.find(function (r) { return r.cle === choix.robinet; });
    const W = taille.largeur, D = taille.profondeur;
    mesures = { largeur: W, profondeur: D };
    const gauche = -W / 2, fond = -D / 2;

    // Où va chaque chose. Zone mouillée dans le coin du fond à gauche.
    const largeurHumide = choix.bain === 'douche' ? 0.97 : 1.52;
    const deplacer = choix.plomberie === 'deplacer';
    const largeurVanite = vanite.double ? 1.52 : 0.91;
    const largeurColonnes = vanite.colonnes ? 0.36 : 0;
    // Garder : vanité sur le mur de gauche, toilette sur le mur du fond.
    // Déplacer : vanité sur le mur du fond, toilette sur le mur de gauche (si la vanité y entre).
    const placeAuFond = W - largeurHumide - 0.2;
    const vaniteAuFond = deplacer && placeAuFond >= largeurVanite + 2 * largeurColonnes;
    const fenetre = { x1: W - 1.1, x2: W - 0.35, y1: 1.15, y2: 2.05 };   // sur le mur du fond, à droite

    // --- Le sous-plancher et le plancher de céramique ---
    const sousPlancher = new THREE.Mesh(new THREE.BoxGeometry(W, 0.04, D), M.sousPlancher);
    sousPlancher.position.set(0, -0.02, 0);
    sousPlancher.receiveShadow = true;
    contreplaque.repeat.set(W / 1.2, D / 1.2);
    piece.add(sousPlancher);
    const sol = new THREE.Group();
    const formatSol = Math.max(ceramique.largeur, 0.61);
    const matSol = new THREE.MeshPhysicalMaterial({ map: dalle(ceramique), roughness: ceramique.lustre + 0.05, clearcoat: 0.6, clearcoatRoughness: 0.08 });
    let nSol = 0;
    for (let x = gauche; x < W / 2 - 0.01; x += formatSol) {
      for (let z = fond; z < D / 2 - 0.01; z += formatSol) {
        const x2 = Math.min(W / 2, x + formatSol), z2 = Math.min(D / 2, z + formatSol);
        // Le fond de douche est en mosaïque : on n'y met pas de grandes tuiles.
        const dansDouche = choix.bain !== 'bain-douche' && (x + x2) / 2 < gauche + largeurHumide && (z + z2) / 2 < fond + 0.97;
        if (dansDouche || (choix.bain === 'bain-douche' && (x + x2) / 2 < gauche + largeurHumide && (z + z2) / 2 < fond + 0.78)) continue;
        const geo = new THREE.PlaneGeometry(x2 - x - 0.006, z2 - z - 0.006);
        const uv = geo.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, (x - gauche + uv.getX(i) * (x2 - x)) / 2.4 + 0.3, (z - fond + uv.getY(i) * (z2 - z)) / 2.4 + 0.5);
        const t = new THREE.Mesh(geo, matSol);
        t.rotation.x = -Math.PI / 2;
        t.position.set((x + x2) / 2, 0.012, (z + z2) / 2);
        t.receiveShadow = true;
        sol.add(animer(t, 2 + nSol * 0.004, new THREE.Vector3(0, 0.3, 0)));
        nSol++;
      }
    }
    // Le joint sous le plancher : un aplat de la couleur des joints, qui arrive avec la céramique.
    const jointSol = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ color: couleur(ceramique.joint), roughness: 0.9 }));
    jointSol.rotation.x = -Math.PI / 2;
    jointSol.position.y = 0.006;
    jointSol.receiveShadow = true;
    sol.add(animer(jointSol, 1.95, new THREE.Vector3(0, 0.01, 0)));
    piece.add(sol);

    // --- Les deux murs ---
    const zoneHumideFond = { x1: 0, x2: largeurHumide + 0.05, hauteur: choix.bain === 'douche' || choix.bain === 'autoportant' ? 2.1 : 1.95 };
    const murFond = construireMur(W, ceramique, zoneHumideFond, [fenetre], 0.15);
    murFond.position.set(gauche, 0, fond);
    piece.add(murFond);
    const zoneHumideGauche = { x1: D - 0.97, x2: D, hauteur: zoneHumideFond.hauteur };
    const murGauche = construireMur(D, ceramique, zoneHumideGauche, [], 0);
    murGauche.rotation.y = Math.PI / 2;
    murGauche.position.set(gauche, 0, D / 2);
    piece.add(murGauche);
    // Les joints des murs : les panneaux prennent la couleur des joints quand la céramique arrive.

    // --- La fenêtre (cadre blanc, ciel clair) ---
    const cadreFenetre = new THREE.Group();
    const fl = fenetre.x2 - fenetre.x1, fh = fenetre.y2 - fenetre.y1;
    cadreFenetre.add(new THREE.Mesh(new THREE.PlaneGeometry(fl, fh), M.ciel));
    cadreFenetre.add(boite(fl + 0.08, 0.05, 0.08, M.cadre, 0, fh / 2, 0.02));
    cadreFenetre.add(boite(fl + 0.08, 0.06, 0.12, M.cadre, 0, -fh / 2, 0.04));
    cadreFenetre.add(boite(0.05, fh, 0.08, M.cadre, -fl / 2, 0, 0.02));
    cadreFenetre.add(boite(0.05, fh, 0.08, M.cadre, fl / 2, 0, 0.02));
    cadreFenetre.add(boite(0.03, fh, 0.05, M.cadre, 0, 0, 0.02));
    cadreFenetre.position.set(gauche + (fenetre.x1 + fenetre.x2) / 2, (fenetre.y1 + fenetre.y2) / 2, fond + 0.005);
    piece.add(animer(cadreFenetre, 0.5, new THREE.Vector3(0, 0, 0.4)));

    // --- Les équipements (de 3 à 4 sur la ligne du chantier) ---
    const robinet = construireRobinet(robinetterie, 0.2);
    const metal = robinet.metal;

    // La douche ou le bain, dans le coin du fond à gauche.
    if (choix.bain === 'bain-douche') {
      const bain = new THREE.Group();
      bain.add(boite(largeurHumide, 0.52, 0.78, M.porcelaine, 0, 0.26, 0));
      const creux = boite(largeurHumide - 0.14, 0.02, 0.62, M.creux, 0, 0.52, 0);
      bain.add(creux);
      bain.position.set(gauche + largeurHumide / 2, 0, fond + 0.39);
      piece.add(animer(bain, 3.0, new THREE.Vector3(0, 0.6, 0)));
      // Paroi vitrée sur la moitié du bain.
      const paroi = new THREE.Mesh(new THREE.BoxGeometry(0.008, 1.45, 0.75), M.verre);
      paroi.position.set(gauche + largeurHumide * 0.55, 0.52 + 0.73, fond + 0.39);
      piece.add(animer(paroi, 3.35, new THREE.Vector3(0, 0.5, 0)));
    } else {
      // Fond de douche en mosaïque et seuil.
      const base = new THREE.Mesh(new THREE.PlaneGeometry(largeurHumide - 0.01, 0.96), M.mosaique);
      mosaique.repeat.set(largeurHumide * 2, 2);
      base.rotation.x = -Math.PI / 2;
      base.position.set(gauche + largeurHumide / 2, 0.011, fond + 0.485);
      base.receiveShadow = true;
      piece.add(animer(base, 2.05, new THREE.Vector3(0, 0.3, 0)));
      // Paroi vitrée fixe sur le côté droit de la douche, avec sa barre de soutien.
      const paroi = new THREE.Mesh(new THREE.BoxGeometry(0.008, 2.0, 0.9), M.verre);
      paroi.position.set(gauche + largeurHumide, 1.0, fond + 0.47);
      piece.add(animer(paroi, 3.35, new THREE.Vector3(0, 0.5, 0)));
      piece.add(animer(boite(0.018, 0.018, 0.9, metal, gauche + largeurHumide, 2.0, fond + 0.47), 3.4, new THREE.Vector3(0, 0.4, 0)));
    }
    // Pomme de douche de plafond, bras et mitigeur, sur le mur du fond.
    const douche = new THREE.Group();
    douche.add(boite(0.02, 0.02, 0.38, metal, 0, 2.12, 0.19));
    const pomme = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.015, 40), metal);
    pomme.position.set(0, 2.1, 0.38);
    pomme.castShadow = true;
    douche.add(pomme);
    const mitigeur = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.02, 40), metal);
    mitigeur.rotation.x = Math.PI / 2;
    mitigeur.position.set(0, 1.1, 0.01);
    douche.add(mitigeur);
    douche.position.set(gauche + largeurHumide / 2, 0, fond);
    piece.add(animer(douche, 3.15, new THREE.Vector3(0, 0.4, 0)));
    // La niche encastrée, au mur de gauche, dans la douche.
    if (choix.bain !== 'bain-douche') {
      const niche = boite(0.012, 0.36, 0.6, M.creux, gauche + 0.004, 1.35, fond + 0.48);
      piece.add(animer(niche, 2.7, new THREE.Vector3(0.1, 0, 0)));
    }

    // Le bain autoportant : une forme tournée, posée au milieu, devant la fenêtre.
    if (choix.bain === 'autoportant') {
      const profil = [[0, 0.02], [0.34, 0.02], [0.4, 0.1], [0.42, 0.4], [0.44, 0.58], [0.4, 0.6], [0.37, 0.42], [0.33, 0.14], [0, 0.12]];
      const geo = new THREE.LatheGeometry(profil.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 64);
      const bain = new THREE.Mesh(geo, M.porcelaine);
      bain.scale.set(1.9, 1, 1);
      bain.castShadow = true;
      bain.receiveShadow = true;
      bain.position.set(gauche + largeurHumide + 1.0, 0, fond + 0.6);
      piece.add(animer(bain, 3.05, new THREE.Vector3(0, 0.7, 0)));
      // Robinet sur pied, à côté du bain.
      const pied = new THREE.Group();
      pied.add(boite(0.035, 0.95, 0.035, metal, 0, 0.475, 0));
      pied.add(boite(0.035, 0.035, 0.22, metal, 0, 0.95, 0.1));
      pied.position.set(gauche + largeurHumide + 1.0 + 0.85, 0, fond + 0.6);
      pied.rotation.y = Math.PI / 2;
      piece.add(animer(pied, 3.45, new THREE.Vector3(0, 0.4, 0)));
    }

    // La toilette : cuvette tournée, réservoir, couvercle.
    function construireToilette() {
      const t = new THREE.Group();
      const cuvette = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.11, 0], [0.13, 0.2], [0.19, 0.36], [0.2, 0.4], [0, 0.4]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 40), M.porcelaine);
      cuvette.scale.set(0.9, 1, 1.25);
      cuvette.position.z = 0.33;
      cuvette.castShadow = true;
      t.add(cuvette);
      t.add(boite(0.36, 0.03, 0.46, M.porcelaine, 0, 0.415, 0.33));
      t.add(boite(0.42, 0.36, 0.17, M.porcelaine, 0, 0.6, 0.1));
      t.add(boite(0.44, 0.03, 0.19, M.porcelaine, 0, 0.795, 0.1));
      return t;
    }
    const toilette = construireToilette();
    if (vaniteAuFond) {
      toilette.rotation.y = Math.PI / 2;
      toilette.position.set(gauche, 0, D / 2 - 0.55);
    } else {
      // Sous la fenêtre si possible, sinon juste après la zone mouillée.
      const xToilette = Math.max(gauche + largeurHumide + (choix.bain === 'autoportant' ? 2.2 : 0.55), gauche + (fenetre.x1 + fenetre.x2) / 2);
      toilette.position.set(Math.min(xToilette, W / 2 - 0.3), 0, fond);
    }
    piece.add(animer(toilette, 3.1, new THREE.Vector3(0, 0.6, 0)));

    // La vanité flottante, son comptoir, ses lavabos, ses robinets, ses colonnes et son miroir.
    const bloc = new THREE.Group();
    const bois = new THREE.MeshPhysicalMaterial({ color: couleur(vanite.bois), roughness: vanite.bois === '#f2f1ee' ? 0.2 : 0.55, clearcoat: vanite.bois === '#f2f1ee' ? 0.8 : 0.2 });
    bloc.add(boite(largeurVanite, 0.5, 0.48, bois, 0, 0.62, 0.24));
    // Le joint entre les tiroirs, pour qu'on lise deux étages.
    bloc.add(boite(largeurVanite - 0.04, 0.006, 0.005, M.coupe, 0, 0.62, 0.482));
    bloc.add(boite(largeurVanite + 0.02, 0.035, 0.5, M.comptoir, 0, 0.885, 0.25));
    const lavabos = vanite.double ? [-largeurVanite / 4, largeurVanite / 4] : [0];
    lavabos.forEach(function (x) {
      bloc.add(boite(0.42, 0.012, 0.3, M.creux, x, 0.9, 0.27));
      const r = construireRobinet(robinetterie, 0.2).groupe;
      r.position.set(x, 0.9, 0.05);
      bloc.add(r);
    });
    if (vanite.colonnes) {
      [-1, 1].forEach(function (cote) {
        bloc.add(boite(largeurColonnes, 1.55, 0.34, bois, cote * (largeurVanite / 2 + largeurColonnes / 2 + 0.06), 1.17, 0.17));
      });
    }
    // Le miroir : rétroéclairé (une lueur derrière) ou simple.
    const miroir = boite(largeurVanite - 0.1, 0.8, 0.02, M.miroir, 0, 1.55, 0.03);
    bloc.add(miroir);
    if (choix.miroir) {
      const lueur = new THREE.Mesh(new THREE.PlaneGeometry(largeurVanite + 0.02, 0.92), M.lueur);
      lueur.position.set(0, 1.55, 0.012);
      bloc.add(lueur);
    }
    if (vaniteAuFond) {
      bloc.position.set(gauche + largeurHumide + 0.2 + largeurColonnes + 0.06 + largeurVanite / 2, 0, fond);
    } else {
      bloc.rotation.y = Math.PI / 2;
      const zCentre = Math.min(D / 2 - largeurVanite / 2 - largeurColonnes - 0.15, fond + 0.97 + 0.2 + largeurColonnes + 0.06 + largeurVanite / 2);
      bloc.position.set(gauche, 0, zCentre);
    }
    piece.add(animer(bloc, 3.2, new THREE.Vector3(0, 0.6, 0)));

    // Ce qui ne se voit pas d'habitude : on garde les objets de l'ossature visibles à travers le chantier.
    piece.traverse(function (o) { if (o.isMesh && o.material === M.verre) o.castShadow = false; });

    // --- Les cotes (affichées en mode « au millimètre ») ---
    const bleu = new THREE.LineBasicMaterial({ color: 0x3aa0f0 });
    function cote(a, b, texte) {
      const geo = new THREE.BufferGeometry().setFromPoints([a, b]);
      const ligne = new THREE.Line(geo, bleu);
      ligne.visible = false;
      ligne.userData.estCote = true;
      piece.add(ligne);
      cotes.push({ a: a, b: b, texte: texte, ligne: ligne });
    }
    const mm = function (m) { return Math.round(m * 1000).toLocaleString('fr-CA') + ' mm'; };
    cote(new THREE.Vector3(gauche, 0.02, D / 2 + 0.25), new THREE.Vector3(W / 2, 0.02, D / 2 + 0.25), mm(W));
    cote(new THREE.Vector3(W / 2 + 0.25, 0.02, fond), new THREE.Vector3(W / 2 + 0.25, 0.02, D / 2), mm(D));
    cote(new THREE.Vector3(gauche - 0.25, 0, fond), new THREE.Vector3(gauche - 0.25, HAUTEUR, fond), mm(HAUTEUR));
    cote(new THREE.Vector3(gauche, HAUTEUR + 0.12, fond + 0.02), new THREE.Vector3(gauche + largeurHumide, HAUTEUR + 0.12, fond + 0.02), mm(largeurHumide));

    // On replace tout de suite chaque objet selon l'état actuel du chantier.
    mettreAJourChantier(pose.chantier, true);
  }

  // ---------------------------------------------------------------
  // LE CHANTIER : place chaque objet selon l'avancement (0 à 4)
  // ---------------------------------------------------------------
  let dernierChantier = -1;
  function mettreAJourChantier(valeur, force) {
    if (!force && Math.abs(valeur - dernierChantier) < 0.0005) return;
    dernierChantier = valeur;
    animes.forEach(function (a) {
      const t = Math.min(1, Math.max(0, (valeur - a.debut) / 0.12));
      a.objet.visible = t > 0;
      const reste = 1 - t;
      const glisse = reste * reste;   // arrive vite, se pose doucement
      a.objet.position.set(
        a.objet.userData.place.x + a.depart.x * glisse,
        a.objet.userData.place.y + a.depart.y * glisse,
        a.objet.userData.place.z + a.depart.z * glisse
      );
    });
    // Les croisillons arrivent avec leur tuile et repartent quand toute la céramique est posée.
    croisillons.forEach(function (c) {
      c.visible = valeur > c.userData.moment && valeur < 3.0;
    });
  }

  // ---------------------------------------------------------------
  // LES COTES : de petites étiquettes HTML placées sur les lignes bleues
  // ---------------------------------------------------------------
  const calqueCotes = document.getElementById('cotes');
  let cotesVisibles = false;
  function montrerCotes(oui) {
    cotesVisibles = oui;
    calqueCotes.classList.toggle('visible', oui);
  }
  function placerEtiquettes() {
    calqueCotes.innerHTML = '';
    if (!cotesVisibles || pose.visible < 0.5) return;
    const milieu = new THREE.Vector3();
    cotes.forEach(function (c) {
      c.ligne.visible = true;
      milieu.copy(c.a).add(c.b).multiplyScalar(0.5);
      c.ligne.localToWorld(milieu);
      milieu.project(camera);
      const span = document.createElement('span');
      span.textContent = c.texte;
      span.style.transform = 'translate(' + ((milieu.x + 1) / 2 * window.innerWidth) + 'px,' + ((1 - milieu.y) / 2 * window.innerHeight) + 'px) translate(-50%, -50%)';
      calqueCotes.appendChild(span);
    });
  }

  // ---------------------------------------------------------------
  // LA BOUCLE : la maquette suit doucement la pose demandée
  // ---------------------------------------------------------------
  const pose = { x: 0, y: 0, echelle: 1, rotY: -0.55, chantier: 4, visible: 1 };
  let cible = Object.assign({}, pose);
  let rotationMain = 0;      // ce que la souris ou le doigt a ajouté
  let largeurVue = 1, hauteurVue = 1;

  function redimensionner() {
    rendu.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    const distance = camera.position.length();
    hauteurVue = 2 * distance * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    largeurVue = hauteurVue * camera.aspect;
  }
  window.addEventListener('resize', redimensionner);
  redimensionner();

  let avant = performance.now() / 1000;
  function boucle() {
    const maintenant = performance.now() / 1000;
    const dt = Math.min(0.05, maintenant - avant);
    avant = maintenant;
    const vitesse = 1 - Math.exp(-dt * 5);   // RÉGLAGE : plus haut = plus nerveux
    Object.keys(pose).forEach(function (k) { pose[k] += (cible[k] - pose[k]) * vitesse; });
    rotationMain *= 1 - dt * 0.6;           // la rotation à la main revient doucement

    pivot.position.set(pose.x * largeurVue, pose.y * hauteurVue, 0);
    pivot.scale.setScalar(Math.max(0.0001, pose.echelle * (0.6 + 0.4 * pose.visible)));
    pivot.visible = pose.visible > 0.02;
    maquette.rotation.y = pose.rotY + rotationMain;
    toile.style.opacity = Math.min(1, pose.visible * 1.4).toFixed(3);
    mettreAJourChantier(pose.chantier, false);

    if (pivot.visible) rendu.render(scene, camera);
    placerEtiquettes();
    requestAnimationFrame(boucle);
  }
  requestAnimationFrame(boucle);

  return {
    construire: construire,
    appliquer: function (nouvelle) { cible = nouvelle; },
    montrerCotes: montrerCotes,
    // Glisser la souris ou le doigt fait tourner la maquette (limité, pour ne jamais voir le dos des murs).
    tourner: function (dx) { rotationMain = Math.max(-0.55, Math.min(0.75, rotationMain + dx * 0.006)); },
    etat: function () { return pose; }
  };
})();
