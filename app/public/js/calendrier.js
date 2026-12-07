// =========================================================
// calendrier.js — affichage de l'écran Calendrier
// Le mois en grille : un point coloré par échéance, les jours
// en retard entourés de rouge. Un clic sur un jour affiche
// ses factures en dessous.
// =========================================================

import { creer } from './dom.js';
import { couleurCategorie, jourEtMois, statut, versTexte, versDate } from './format.js';
import { ligneFacture } from './factures.js';

const NOMS_JOURS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];

const el = {
  grille:  document.getElementById('calendrier'),
  legende: document.getElementById('cal-legende'),
  titre:   document.getElementById('cal-titre'),
  liste:   document.getElementById('cal-liste'),
};

// Une case du calendrier
function caseJour(date, factures, { aujourdhui, choisi, quandChoisi }) {
  const texte = versTexte(date);
  const duJour = factures.filter(f => f.echeance === texte);

  const bouton = creer('button', 'jour');
  bouton.type = 'button';
  bouton.setAttribute('aria-pressed', String(texte === choisi));
  bouton.setAttribute('aria-label', `${jourEtMois(date)}, ${duJour.length} facture(s)`);
  if (texte === aujourdhui) bouton.classList.add('jour--aujourdhui');
  if (duJour.some(f => statut(f).type === 'retard')) bouton.classList.add('jour--retard');

  const points = creer('span', 'jour__points');
  duJour.forEach(f => {
    const point = creer('span', 'jour__point');
    if (f.payee) point.classList.add('jour__point--payee');
    point.style.setProperty('--couleur', couleurCategorie(f.categorie));
    points.append(point);
  });

  bouton.append(creer('span', '', String(date.getDate())), points);
  bouton.addEventListener('click', () => quandChoisi(texte));
  return bouton;
}

// Dessine tout l'écran
// - mois : Date du 1er jour du mois affiché
// - choisi : jour sélectionné ("2026-12-05") ou null
export function afficherCalendrier({ mois, factures, choisi, quandChoisi, actions, ajouterLe }) {
  const annee = mois.getFullYear();
  const numero = mois.getMonth();
  const nbJours = new Date(annee, numero + 1, 0).getDate();
  const decalage = (new Date(annee, numero, 1).getDay() + 6) % 7; // lundi = 0
  const aujourdhui = versTexte(new Date());

  // Grille : noms des jours, cases vides avant le 1er, puis les jours du mois
  const cases = NOMS_JOURS.map(nom => creer('div', 'calendrier__nom-jour', nom));
  for (let i = 0; i < decalage; i++) cases.push(creer('div', 'jour jour--vide'));
  for (let jour = 1; jour <= nbJours; jour++) {
    cases.push(caseJour(new Date(annee, numero, jour), factures, { aujourdhui, choisi, quandChoisi }));
  }
  el.grille.replaceChildren(...cases);

  // Légende : les catégories présentes ce mois-ci
  const categories = [...new Set(factures.map(f => f.categorie))];
  el.legende.replaceChildren(...categories.map(nom => {
    const item = creer('span', 'legende__item', nom);
    item.style.setProperty('--couleur', couleurCategorie(nom));
    return item;
  }));

  // Factures du jour choisi
  if (!choisi || !choisi.startsWith(versTexte(mois).slice(0, 7))) {
    el.titre.textContent = 'Choisis un jour';
    el.liste.replaceChildren();
    return;
  }
  const date = versDate(choisi);
  el.titre.textContent = jourEtMois(date);

  const duJour = factures.filter(f => f.echeance === choisi);
  if (duJour.length === 0) {
    const vide = creer('li', 'liste__vide', 'Rien à payer ce jour-là. ');
    const lien = creer('button', 'bouton', '+ Ajouter une facture à cette date');
    lien.type = 'button';
    lien.addEventListener('click', () => ajouterLe(date));
    vide.append(lien);
    el.liste.replaceChildren(vide);
  } else {
    el.liste.replaceChildren(...duJour.map(f => ligneFacture(f, actions)));
  }
}
