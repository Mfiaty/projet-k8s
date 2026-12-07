// =========================================================
// factures.js — affichage de l'écran Factures
// Reçoit des données, dessine la page. Ne fait aucun appel
// au serveur : les actions sont transmises via "actions".
// =========================================================

import { euros, statut, totaux } from './format.js';
import { creer, iconeCoche } from './dom.js';

// Dessine le total et les pastilles
export function afficherResume(factures, elements) {
  const { total, paye, reste, retards } = totaux(factures);
  elements.total.textContent = euros(total);

  elements.pastilles.replaceChildren(
    creer('span', 'pastille pastille--vert', `${euros(paye)} payés`),
    creer('span', 'pastille pastille--bleu', `${euros(reste)} restants`),
  );
  if (retards > 0) {
    elements.pastilles.append(creer('span', 'pastille pastille--rouge', `${retards} en retard`));
  }
}

// Une ligne de facture (exportée : le calendrier la réutilise)
export function ligneFacture(facture, actions) {
  const s = statut(facture);

  const ligne = creer('li', 'facture');
  if (facture.payee) ligne.classList.add('facture--payee');

  const coche = creer('button', 'facture__coche');
  coche.type = 'button';
  coche.setAttribute('aria-label', facture.payee ? 'Marquer non payée' : 'Marquer payée');
  coche.append(iconeCoche());
  coche.addEventListener('click', evenement => {
    evenement.stopPropagation(); // ne pas ouvrir le panneau en cochant
    actions.basculerPayee(facture);
  });

  const infos = creer('div', 'facture__infos');
  const sousTitre = creer('span', 'facture__statut', s.texte);
  if (s.type === 'retard') sousTitre.classList.add('facture__statut--retard');
  if (s.type === 'bientot') sousTitre.classList.add('facture__statut--bientot');
  infos.append(creer('div', 'facture__nom', facture.nom), sousTitre);

  const montant = creer('span', 'facture__montant', euros(facture.montant));

  ligne.append(coche, infos, montant);
  ligne.addEventListener('click', () => actions.ouvrir(facture));
  return ligne;
}

// Dessine la liste
export function afficherListe(factures, liste, actions) {
  if (factures.length === 0) {
    liste.replaceChildren(creer('li', 'liste__vide', 'Aucune facture ce mois-ci.'));
    return;
  }
  liste.replaceChildren(...factures.map(f => ligneFacture(f, actions)));
}
