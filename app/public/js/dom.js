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
