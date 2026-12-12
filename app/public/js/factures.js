// =========================================================
// factures.js — affichage de l'écran Factures
// Reçoit des données, dessine la page. Ne fait aucun appel
// au serveur : les actions sont transmises via "actions".
// =========================================================

import { couleurCategorie, euros, statut, totaux } from './format.js';
import { creer, etatVide, iconeCoche } from './dom.js';

// Dessine le total et les pastilles
export function afficherResume(factures, elements) {
  const { total, paye, reste, retards } = totaux(factures);
  elements.total.textContent = euros(total);
  // Barre de progression « payé / total » dans la carte
  elements.progression.style.width = total ? `${paye / total * 100}%` : '0';

  elements.pastilles.replaceChildren(
    creer('span', 'pastille pastille--vert', `${euros(paye)} payés`),
    creer('span', 'pastille pastille--bleu', `${euros(reste)} restants`),
  );
  if (retards > 0) {
    elements.pastilles.append(creer('span', 'pastille pastille--rouge', `${retards} en retard`));
  }
}

// Une ligne de facture (exportée : le calendrier la réutilise)
export function ligneFacture(facture, actions, position = 0) {
  const s = statut(facture);

  const ligne = creer('li', 'facture');
  if (facture.payee) ligne.classList.add('facture--payee');
  ligne.style.setProperty('--i', position);                         // apparition en cascade
  ligne.style.setProperty('--couleur', couleurCategorie(facture.categorie));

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
  const nom = creer('div', 'facture__nom');
  nom.append(creer('span', 'facture__texte', facture.nom));
  if (facture.recurrente) nom.append(creer('span', 'facture__badge', 'mensuel'));
  infos.append(nom, sousTitre);

  // Icône colorée : l'initiale, dans la couleur de la catégorie
  const icone = creer('span', 'icone', facture.nom.trim()[0].toUpperCase());
  icone.setAttribute('aria-hidden', 'true');

  const montant = creer('span', 'facture__montant', euros(facture.montant));

  ligne.append(coche, icone, infos, montant);
  ligne.addEventListener('click', () => actions.ouvrir(facture));
  return ligne;
}

// Dessine la liste
export function afficherListe(factures, liste, actions) {
  if (factures.length === 0) {
    liste.replaceChildren(etatVide({
      balise: 'li',
      type: 'factures',
      titre: 'Aucune facture ce mois-ci',
      texte: 'Ajoute ta première facture pour suivre tes dépenses.',
      bouton: '+ Ajouter une facture',
      quandClic: () => actions.ajouter(),
    }));
    return;
  }
  liste.replaceChildren(...factures.map((f, i) => ligneFacture(f, actions, i)));
}
