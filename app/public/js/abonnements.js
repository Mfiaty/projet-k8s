// =========================================================
// abonnements.js — affichage de l'écran Abonnements
// Les factures récurrentes, leur coût par mois et par an,
// avec un bouton pour arrêter chacune.
// =========================================================

import { creer, etatVide } from './dom.js';
import { couleurCategorie, euros, versDate } from './format.js';

const el = {
  total:     document.getElementById('abo-total'),
  pastilles: document.getElementById('abo-pastilles'),
  liste:     document.getElementById('abo-liste'),
};

function ligneAbonnement(abo, quandArrete) {
  const ligne = creer('div', 'abonnement');
  ligne.style.setProperty('--couleur', couleurCategorie(abo.categorie));

  const icone = creer('span', 'icone', abo.nom.trim()[0].toUpperCase());
  icone.setAttribute('aria-hidden', 'true');

  const infos = creer('div', 'abonnement__infos');
  infos.append(
    creer('div', 'abonnement__nom', abo.nom),
    creer('div', 'abonnement__detail', `${abo.categorie} · le ${versDate(abo.echeance).getDate()} du mois`),
  );

  const arreter = creer('button', 'abonnement__arreter', 'Arrêter');
  arreter.type = 'button';
  arreter.setAttribute('aria-label', `Arrêter l’abonnement ${abo.nom}`);
  arreter.addEventListener('click', () => quandArrete(abo));

  ligne.append(
    icone,
    infos,
    creer('span', 'abonnement__montant', euros(abo.montant)),
    creer('span', 'abonnement__an', `${euros(abo.montant * 12)} / an`),
    arreter,
  );
  return ligne;
}

export function afficherAbonnements(abonnements, quandArrete) {
  const parMois = abonnements.reduce((s, a) => s + a.montant, 0);

  el.total.textContent = `${euros(parMois)} / mois`;
  el.pastilles.replaceChildren(
    creer('span', 'pastille pastille--rouge', `${euros(parMois * 12)} par an`),
    creer('span', 'pastille pastille--bleu',
      `${abonnements.length} abonnement${abonnements.length > 1 ? 's' : ''}`),
  );

  el.liste.replaceChildren(...(abonnements.length
    ? abonnements.map(a => ligneAbonnement(a, quandArrete))
    : [etatVide({
        type: 'abonnements',
        titre: 'Aucun abonnement pour l’instant',
        texte: 'Active « Tous les mois » sur une facture pour la suivre ici.',
      })]));
}
