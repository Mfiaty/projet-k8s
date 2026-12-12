// =========================================================
// main.js — point d'entrée : l'état de l'app et les événements
// =========================================================

import { api } from './api.js';
import { nomDuMois, cleDuMois, decalerMois, versDate, versTexte } from './format.js';
import { afficherResume, afficherListe } from './factures.js';
import { afficherCalendrier } from './calendrier.js';
import { afficherStatistiques } from './statistiques.js';
import { afficherAbonnements } from './abonnements.js';
import { afficherSysteme } from './systeme.js';
import { creerPanneau } from './panneau.js';
import { creerToast } from './toast.js';

// Raccourcis vers les éléments de la page
const el = {
  ajouter:   document.getElementById('ajouter'),
  mois:      document.getElementById('mois'),
  moisNom:   document.getElementById('mois-nom'),
  moisPrec:  document.getElementById('mois-prec'),
  moisSuiv:  document.getElementById('mois-suiv'),
  total:     document.getElementById('total'),
  pastilles: document.getElementById('pastilles'),
  progression: document.getElementById('progression'),
  heure:     document.getElementById('heure'),
  liste:     document.getElementById('liste'),
  etat:      document.getElementById('etat'),
  pod:       document.getElementById('pod'),
  liens:     document.querySelectorAll('.menu__lien'),
  ecrans:    document.querySelectorAll('.ecran'),
};

// Les écrans de l'app : nom dans l'adresse (#/nom) -> fonction qui le charge
const ECRANS = {
  factures:     () => chargerFactures(),
  calendrier:   () => chargerFactures(),
  statistiques: () => chargerStatistiques(),
  abonnements:  () => chargerAbonnements(),
  systeme:      () => rafraichirSysteme(),
};
// Écrans qui affichent le sélecteur de mois
const ECRANS_AVEC_MOIS = ['factures', 'calendrier', 'statistiques'];

// État de l'app : tout ce qui peut changer est ici
const etat = {
  mois: decalerMois(new Date(), 0), // 1er jour du mois affiché
  factures: [],
  masquees: new Set(),              // factures supprimées mais encore annulables
  ecran: 'factures',
  jourChoisi: versTexte(new Date()), // jour sélectionné dans le calendrier
};

let minuteurSysteme = null;
let panneau; // créé au démarrage, une fois les catégories connues
const toast = creerToast();

// Factures à afficher : toutes sauf celles en cours de suppression
function facturesVisibles() {
  return etat.factures.filter(f => !etat.masquees.has(f.id));
}

// Actions déclenchées depuis une ligne de facture
const actions = {
  async basculerPayee(facture) {
    await api.modifier(facture.id, { payee: !facture.payee });
    await chargerFactures();
  },
  ouvrir(facture) {
    panneau.ouvrir(facture);
  },
  ajouter() {
    panneau.ouvrir(null, dateParDefaut());
  },
};

// ----- Suppression avec « Annuler » -----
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
        await chargerFactures();
      }
    },
  });
}

// ----- Chargement et affichage -----

// Redessine l'écran courant à partir de l'état (sans appeler le serveur)
function rendre() {
  el.moisNom.textContent = nomDuMois(etat.mois);
  const factures = facturesVisibles();

  if (etat.ecran === 'factures') {
    afficherResume(factures, el);
    afficherListe(factures, el.liste, actions);
  }
  if (etat.ecran === 'calendrier') {
    afficherCalendrier({
      mois: etat.mois,
      factures,
      choisi: etat.jourChoisi,
      actions,
      quandChoisi(jour) {
        etat.jourChoisi = jour;
        rendre();
      },
      ajouterLe: date => panneau.ouvrir(null, date),
    });
  }
}

async function chargerFactures() {
  try {
    etat.factures = await api.factures(cleDuMois(etat.mois));
  } catch {
    etat.factures = [];
  }
  rendre();
}

async function chargerStatistiques() {
  el.moisNom.textContent = nomDuMois(etat.mois);
  try {
    afficherStatistiques(await api.stats(cleDuMois(etat.mois)));
  } catch {
    // le serveur ne répond pas : on garde le dernier affichage
  }
}

async function chargerAbonnements() {
  try {
    afficherAbonnements(await api.abonnements(), arreterAbonnement);
  } catch {
    // idem
  }
}

async function arreterAbonnement(abo) {
  await api.arreterAbonnement(abo.nom);
  toast.afficher(`« ${abo.nom} » ne sera plus recréée chaque mois`, { libelle: 'OK', duree: 3000 });
  chargerAbonnements();
}

async function rafraichirSysteme() {
  try {
    afficherSysteme(await api.systeme());
  } catch {
    // idem
  }
}

function changerDeMois(nombre) {
  etat.mois = decalerMois(etat.mois, nombre);
  ECRANS[etat.ecran]();
}

// Après un ajout ou une modification : on affiche le mois de la facture
function apresEnregistrement(facture) {
  etat.mois = decalerMois(versDate(facture.echeance), 0);
  etat.jourChoisi = facture.echeance;
  ECRANS[etat.ecran]();
}

// Date proposée pour une nouvelle facture : le jour choisi dans le calendrier,
// sinon le même jour que aujourd'hui dans le mois affiché
function dateParDefaut() {
  if (etat.ecran === 'calendrier' && etat.jourChoisi) return versDate(etat.jourChoisi);
  const jour = Math.min(new Date().getDate(), 28);
  return new Date(etat.mois.getFullYear(), etat.mois.getMonth(), jour);
}

// ----- Navigation entre les écrans -----
// L'écran affiché dépend de l'adresse : #/factures, #/systeme…
// Le bouton « Précédent » du navigateur fonctionne donc naturellement.
function ecranDepuisAdresse() {
  const nom = location.hash.replace('#/', '');
  return nom in ECRANS ? nom : 'factures';
}

function afficherEcran() {
  etat.ecran = ecranDepuisAdresse();

  el.ecrans.forEach(section => {
    section.hidden = section.id !== `ecran-${etat.ecran}`;
  });
  el.liens.forEach(lien => {
    if (lien.dataset.ecran === etat.ecran) lien.setAttribute('aria-current', 'page');
    else lien.removeAttribute('aria-current');
  });
  el.mois.hidden = !ECRANS_AVEC_MOIS.includes(etat.ecran);

  // La page Système se met à jour toute seule, mais seulement quand elle est affichée
  clearInterval(minuteurSysteme);
  if (etat.ecran === 'systeme') minuteurSysteme = setInterval(rafraichirSysteme, 3000);

  ECRANS[etat.ecran]();
}

// Heure de la barre d'état du téléphone (simple décor)
function mettreAJourHeure() {
  const maintenant = new Date();
  el.heure.textContent = `${maintenant.getHours()}:${String(maintenant.getMinutes()).padStart(2, '0')}`;
}

// Pastille « PostgreSQL connecté » en haut de l'app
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

// ----- Démarrage -----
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

  // Changement d'écran quand l'adresse change (clic sur le menu, bouton Précédent)
  window.addEventListener('hashchange', afficherEcran);

  afficherEcran();
  mettreAJourHeure();
  setInterval(mettreAJourHeure, 15000);
  verifierBase();
  setInterval(verifierBase, 5000);
}

demarrer();
