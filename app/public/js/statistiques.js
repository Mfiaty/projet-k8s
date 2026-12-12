// =========================================================
// statistiques.js — affichage de l'écran Statistiques
// Trois cartes, les dépenses par catégorie, et l'évolution
// sur 6 mois (partie payée en bleu foncé).
// =========================================================

import { creer, etatVide } from './dom.js';
import { couleurCategorie, euros, eurosArrondis, moisCourt } from './format.js';

const el = {
  cartes:      document.getElementById('stat-cartes'),
  categories:  document.getElementById('stat-categories'),
  histogramme: document.getElementById('stat-histogramme'),
};

function carte(titre, valeur, detail, classeValeur = '') {
  const c = creer('div', 'carte');
  c.append(
    creer('p', 'carte__titre', titre),
    creer('p', `carte__valeur ${classeValeur}`.trim(), valeur),
    creer('p', 'carte__detail', detail),
  );
  return c;
}

// Lance une animation CSS au prochain affichage
function animer(fonction) {
  requestAnimationFrame(() => requestAnimationFrame(fonction));
}

export function afficherStatistiques(stats) {
  const total = stats.par_categorie.reduce((s, c) => s + c.total, 0);
  const nombre = stats.par_categorie.reduce((s, c) => s + c.nombre, 0);

  // ----- Cartes -----
  const moisPrecedent = stats.six_mois.at(-2)?.total || 0;
  const evolution = moisPrecedent ? Math.round((total - moisPrecedent) / moisPrecedent * 100) : null;
  const detailTotal = evolution === null
    ? `${nombre} facture${nombre > 1 ? 's' : ''}`
    : `${evolution > 0 ? '+' : ''}${evolution} % vs mois précédent`;

  el.cartes.replaceChildren(
    carte('Total du mois', euros(total), detailTotal, evolution > 0 ? 'carte__valeur--hausse' : ''),
    carte('La plus chère',
      stats.plus_chere ? euros(stats.plus_chere.montant) : '—',
      stats.plus_chere ? stats.plus_chere.nom : 'aucune facture'),
    carte('Moyenne', nombre ? euros(total / nombre) : '—', 'par facture'),
  );

  // ----- Barres par catégorie -----
  if (stats.par_categorie.length === 0) {
    el.categories.replaceChildren(etatVide({ type: 'factures', titre: 'Pas encore de dépenses ce mois-ci' }));
  } else {
    const max = Math.max(...stats.par_categorie.map(c => c.total));
    el.categories.replaceChildren(...stats.par_categorie.map(c => {
      const ligne = creer('div', 'barre');
      ligne.style.setProperty('--couleur', couleurCategorie(c.categorie));

      const piste = creer('div', 'barre__piste');
      const remplie = creer('div', 'barre__remplie');
      piste.append(remplie);

      const valeur = creer('span', 'barre__valeur', euros(c.total));
      valeur.append(creer('small', '', `${Math.round(c.total / total * 100)} %`));

      ligne.append(creer('span', 'barre__nom', c.categorie), piste, valeur);
      animer(() => { remplie.style.width = `${c.total / max * 100}%`; });
      return ligne;
    }));
  }

  // ----- Histogramme sur 6 mois -----
  const maxMois = Math.max(...stats.six_mois.map(m => m.total), 1);
  el.histogramme.replaceChildren(...stats.six_mois.map(m => {
    const colonne = creer('div', 'colonne');
    if (m.mois === stats.mois) colonne.classList.add('colonne--active');

    const barre = creer('div', 'colonne__barre');
    const paye = creer('div', 'colonne__paye');
    barre.append(paye);

    colonne.append(
      creer('span', 'colonne__montant', m.total ? eurosArrondis(m.total) : ''),
      barre,
      creer('span', 'colonne__mois', moisCourt(m.mois)),
    );
    animer(() => {
      barre.style.height = `${Math.max(m.total / maxMois * 130, 2)}px`;
      paye.style.height = `${m.total ? m.paye / m.total * 100 : 0}%`;
    });
    return colonne;
  }));
}
