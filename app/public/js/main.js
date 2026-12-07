// =========================================================
// main.js — point d'entrée : l'état de l'app et les événements
// =========================================================

import { api } from './api.js';
import { nomDuMois, cleDuMois, decalerMois, versDate } from './format.js';
import { afficherResume, afficherListe } from './factures.js';
import { creerPanneau } from './panneau.js';
import { creerToast } from './toast.js';

// Raccourcis vers les éléments de la page
const el = {
  ajouter:   document.getElementById('ajouter'),
  moisNom:   document.getElementById('mois-nom'),
  moisPrec:  document.getElementById('mois-prec'),
  moisSuiv:  document.getElementById('mois-suiv'),
  total:     document.getElementById('total'),
  pastilles: document.getElementById('pastilles'),
  liste:     document.getElementById('liste'),
  etat:      document.getElementById('etat'),
  pod:       document.getElementById('pod'),
};

// État de l'app : tout ce qui peut changer est ici
const etat = {
  mois: decalerMois(new Date(), 0), // 1er jour du mois courant
  factures: [],
  masquees: new Set(), // factures supprimées mais encore annulables
};

let panneau; // créé au démarrage, une fois les catégories connues
const toast = creerToast();

// Factures à afficher : toutes sauf celles en cours de suppression
function facturesVisibles() {
  return etat.factures.filter(f => !etat.masquees.has(f.id));
}

// Actions déclenchées depuis la liste
const actions = {
  async basculerPayee(facture) {
    await api.modifier(facture.id, { payee: !facture.payee });
    await charger();
  },
  ouvrir(facture) {
    panneau.ouvrir(facture);
  },
};

// Suppression avec « Annuler » :
// 1. la facture disparaît tout de suite de l'écran
// 2. la vraie suppression n'est envoyée au serveur qu'au bout de 5 s
// 3. un clic sur « Annuler » pendant ce délai la fait revenir
function supprimer(facture) {
  etat.masquees.add(facture.id);
  rendre();

  toast.afficher(`« ${facture.nom} » supprimée`, {
    libelle: 'Annuler',
    duree: 5000,
    quandAction() {
      etat.masquees.delete(facture.id);
      rendre();
    },
    async quandFin() {
      try {
        await api.supprimer(facture.id);
      } finally {
        etat.masquees.delete(facture.id);
        await charger();
      }
    },
  });
}

// Redessine toute la page à partir de l'état
function rendre() {
  const factures = facturesVisibles();
  el.moisNom.textContent = nomDuMois(etat.mois);
  afficherResume(factures, el);
  afficherListe(factures, el.liste, actions);
}

// Récupère les factures du mois puis redessine
async function charger() {
  try {
    etat.factures = await api.factures(cleDuMois(etat.mois));
  } catch {
    etat.factures = [];
  }
  rendre();
}

function changerDeMois(nombre) {
  etat.mois = decalerMois(etat.mois, nombre);
  charger();
}

// Après un ajout ou une modification : on affiche le mois de la facture
function apresEnregistrement(facture) {
  etat.mois = decalerMois(versDate(facture.echeance), 0);
  charger();
}

// Date proposée pour une nouvelle facture : aujourd'hui si on regarde
// le mois courant, sinon le même jour dans le mois affiché
function dateParDefaut() {
  const jour = Math.min(new Date().getDate(), 28);
  return new Date(etat.mois.getFullYear(), etat.mois.getMonth(), jour);
}

// Pastille « PostgreSQL connecté » en bas de page
async function verifierBase() {
  try {
    await api.sante();
    el.etat.className = 'etat etat--ok';
    el.etat.textContent = 'PostgreSQL connecté';
  } catch {
    el.etat.className = 'etat etat--ko';
    el.etat.textContent = 'Base injoignable';
  }
}

// Démarrage
async function demarrer() {
  let info = { pod: '', categories: ['Autre'] };
  try {
    info = await api.info();
  } catch {
    // on continue avec les valeurs par défaut
  }
  el.pod.textContent = info.pod;

  panneau = creerPanneau({
    categories: info.categories,
    quandEnregistre: apresEnregistrement,
    quandSupprime: supprimer,
  });

  el.ajouter.addEventListener('click', () => panneau.ouvrir(null, dateParDefaut()));
  el.moisPrec.addEventListener('click', () => changerDeMois(-1));
  el.moisSuiv.addEventListener('click', () => changerDeMois(1));

  // Si on quitte la page pendant le délai, la suppression part quand même
  window.addEventListener('pagehide', () => toast.terminer());

  await charger();
  verifierBase();
  setInterval(verifierBase, 5000);
}

demarrer();
