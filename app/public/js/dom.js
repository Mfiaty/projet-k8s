// =========================================================
// dom.js — petit outil pour créer des éléments HTML
// Le texte passe toujours par textContent (jamais innerHTML) :
// un nom de facture contenant du HTML s'affiche tel quel au
// lieu d'être exécuté. C'est la protection contre les failles XSS.
// =========================================================

export function creer(balise, classe, texte) {
  const element = document.createElement(balise);
  if (classe) element.className = classe;
  if (texte !== undefined) element.textContent = texte;
  return element;
}

// Coche (icône SVG construite sans innerHTML)
export function iconeCoche() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', '10');
  svg.setAttribute('height', '10');
  svg.setAttribute('viewBox', '0 0 10 10');
  svg.setAttribute('aria-hidden', 'true');
  const trait = document.createElementNS(ns, 'path');
  trait.setAttribute('d', 'M2 5.2l2 2L8 3');
  trait.setAttribute('fill', 'none');
  trait.setAttribute('stroke', '#fff');
  trait.setAttribute('stroke-width', '1.6');
  trait.setAttribute('stroke-linecap', 'round');
  trait.setAttribute('stroke-linejoin', 'round');
  svg.append(trait);
  return svg;
}

// ---------------------------------------------------------
// Illustrations des états vides (SVG construits sans innerHTML)
// ---------------------------------------------------------
const NS = 'http://www.w3.org/2000/svg';

function forme(balise, attributs) {
  const element = document.createElementNS(NS, balise);
  for (const [nom, valeur] of Object.entries(attributs)) {
    // Les couleurs passent par le style pour pouvoir utiliser les variables CSS
    // (et donc suivre le mode sombre)
    if (nom === 'fill' || nom === 'stroke') element.style.setProperty(nom, valeur);
    else element.setAttribute(nom, valeur);
  }
  return element;
}

// Chaque dessin = une liste de formes, dans un cadre de 132 × 104
const DESSINS = {
  // Un ticket de facture avec une coche
  factures: [
    ['ellipse', { cx: 66, cy: 96, rx: 40, ry: 5, fill: 'var(--ligne)' }],
    ['path', { d: 'M40 14h52a4 4 0 0 1 4 4v66l-8-6-8 6-8-6-8 6-8-6-8 6-8-6-8 6V18a4 4 0 0 1 4-4z', fill: 'var(--accent-fond)', stroke: 'var(--accent)', 'stroke-width': 2 }],
    ['rect', { x: 48, y: 28, width: 26, height: 5, rx: 2.5, fill: 'var(--accent)', opacity: .5 }],
    ['rect', { x: 48, y: 40, width: 36, height: 5, rx: 2.5, fill: 'var(--accent)', opacity: .3 }],
    ['rect', { x: 48, y: 52, width: 30, height: 5, rx: 2.5, fill: 'var(--accent)', opacity: .3 }],
    ['circle', { cx: 92, cy: 66, r: 15, fill: 'var(--vert)' }],
    ['path', { d: 'M85 66l5 5 9-9', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }],
    ['circle', { cx: 28, cy: 30, r: 3, fill: 'var(--accent-2)', opacity: .6 }],
    ['circle', { cx: 110, cy: 22, r: 4, fill: 'var(--cat-abonnements)', opacity: .5 }],
  ],
  // Un calendrier avec un jour libre
  jour: [
    ['ellipse', { cx: 66, cy: 96, rx: 40, ry: 5, fill: 'var(--ligne)' }],
    ['rect', { x: 32, y: 18, width: 68, height: 66, rx: 12, fill: 'var(--accent-fond)', stroke: 'var(--accent)', 'stroke-width': 2 }],
    ['path', { d: 'M32 36h68', stroke: 'var(--accent)', 'stroke-width': 2 }],
    ['path', { d: 'M50 12v12M82 12v12', stroke: 'var(--accent)', 'stroke-width': 3, 'stroke-linecap': 'round' }],
    ['rect', { x: 44, y: 46, width: 12, height: 10, rx: 3, fill: 'var(--accent)', opacity: .25 }],
    ['rect', { x: 60, y: 46, width: 12, height: 10, rx: 3, fill: 'var(--accent)', opacity: .25 }],
    ['rect', { x: 76, y: 46, width: 12, height: 10, rx: 3, fill: 'var(--accent)', opacity: .25 }],
    ['rect', { x: 44, y: 62, width: 12, height: 10, rx: 3, fill: 'var(--accent)', opacity: .25 }],
    ['rect', { x: 60, y: 62, width: 12, height: 10, rx: 3, fill: 'var(--accent)' }],
    ['circle', { cx: 112, cy: 30, r: 4, fill: 'var(--cat-energie)', opacity: .6 }],
  ],
  // Deux flèches qui tournent (abonnement)
  abonnements: [
    ['ellipse', { cx: 66, cy: 96, rx: 40, ry: 5, fill: 'var(--ligne)' }],
    ['circle', { cx: 66, cy: 50, r: 36, fill: 'var(--accent-fond)' }],
    ['path', { d: 'M44 50a22 22 0 0 1 37.6-15.5L88 41', fill: 'none', stroke: 'var(--cat-abonnements)', 'stroke-width': 4, 'stroke-linecap': 'round' }],
    ['path', { d: 'M88 28v13H75', fill: 'none', stroke: 'var(--cat-abonnements)', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }],
    ['path', { d: 'M88 50a22 22 0 0 1-37.6 15.5L44 59', fill: 'none', stroke: 'var(--accent)', 'stroke-width': 4, 'stroke-linecap': 'round' }],
    ['path', { d: 'M44 72V59h13', fill: 'none', stroke: 'var(--accent)', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }],
  ],
};

function illustration(type) {
  const svg = forme('svg', { viewBox: '0 0 132 104', class: 'vide__illustration', 'aria-hidden': 'true' });
  for (const [balise, attributs] of DESSINS[type] || DESSINS.factures) svg.append(forme(balise, attributs));
  return svg;
}

// Bloc « rien à afficher » : illustration + titre + texte + bouton facultatif
export function etatVide({ type, titre, texte, bouton, quandClic, balise = 'div' }) {
  const bloc = creer(balise, 'vide');
  bloc.append(illustration(type), creer('p', 'vide__titre', titre));
  if (texte) bloc.append(creer('p', 'vide__texte', texte));
  if (bouton) {
    const b = creer('button', 'vide__bouton', bouton);
    b.type = 'button';
    b.addEventListener('click', quandClic);
    bloc.append(b);
  }
  return bloc;
}
