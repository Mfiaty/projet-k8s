// =========================================================
// main.js — point d'entrée : l'état de l'app et les événements
// =========================================================

import { api } from './api.js';
import { nomDuMois, cleDuMois, decalerMois } from './format.js';
import { afficherResume, afficherListe } from './factures.js';

// Raccourcis vers les éléments de la page
const el = {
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
};

// Actions déclenchées depuis la liste
const actions = {
  async basculerPayee(facture) {
    await api.modifier(facture.id, { payee: !facture.payee });
    await charger();
  },
};

// Redessine toute la page à partir de l'état
function rendre() {
  el.moisNom.textContent = nomDuMois(etat.mois);
  afficherResume(etat.factures, el);
  afficherListe(etat.factures, el.liste, actions);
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
  el.moisPrec.addEventListener('click', () => changerDeMois(-1));
  el.moisSuiv.addEventListener('click', () => changerDeMois(1));

  try {
    const info = await api.info();
    el.pod.textContent = info.pod;
  } catch {
    el.pod.textContent = '';
  }

  await charger();
  verifierBase();
  setInterval(verifierBase, 5000);
}

demarrer();