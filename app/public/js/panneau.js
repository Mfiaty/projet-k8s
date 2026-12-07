// =========================================================
// panneau.js — le panneau latéral d'ajout et de modification
// Il gère le formulaire, la vérification des champs et l'envoi.
// Il ne sait pas ce qui se passe après : il appelle
// "quandEnregistre" et c'est main.js qui décide de la suite.
// =========================================================

import { api } from './api.js';
import { creer } from './dom.js';
import { couleurCategorie, dateCourte, versTexte } from './format.js';

export function creerPanneau({ categories, quandEnregistre, quandSupprime }) {
  const el = {
    corps:      document.body,
    panneau:    document.getElementById('panneau'),
    voile:      document.getElementById('voile'),
    fermer:     document.getElementById('panneau-fermer'),
    titre:      document.getElementById('panneau-titre'),
    formulaire: document.getElementById('formulaire'),
    nom:        document.getElementById('champ-nom'),
    montant:    document.getElementById('champ-montant'),
    echeance:   document.getElementById('champ-echeance'),
    recurrente: document.getElementById('champ-recurrente'),
    note:       document.getElementById('champ-note'),
    categories: document.getElementById('categories'),
    meta:       document.getElementById('panneau-meta'),
    bouton:     document.getElementById('enregistrer'),
    supprimer:  document.getElementById('supprimer'),
  };

  // Facture en cours de modification (null = nouvelle facture)
  let enCours = null;
  let categorieChoisie = 'Autre';

  // ----- Catégories -----
  function dessinerCategories() {
    el.categories.replaceChildren(...categories.map(nom => {
      const bouton = creer('button', 'categorie', nom);
      bouton.type = 'button';
      bouton.style.setProperty('--couleur', couleurCategorie(nom));
      bouton.setAttribute('aria-pressed', String(nom === categorieChoisie));
      bouton.addEventListener('click', () => {
        categorieChoisie = nom;
        dessinerCategories();
      });
      return bouton;
    }));
  }

  // ----- Erreurs -----
  function afficherErreurs(erreurs) {
    el.formulaire.querySelectorAll('[data-champ]').forEach(champ => {
      const message = erreurs[champ.dataset.champ] || '';
      champ.classList.toggle('champ--erreur', Boolean(message));
      champ.querySelector('.champ__erreur').textContent = message;
    });
  }

  // Mêmes règles que le serveur, pour un retour immédiat.
  // Le serveur vérifie quand même : on ne fait jamais confiance au navigateur.
  function verifier(donnees) {
    const erreurs = {};
    if (!donnees.nom.trim()) erreurs.nom = 'Donne un nom à la facture.';
    const montant = Number(donnees.montant.replace(',', '.'));
    if (!donnees.montant || !Number.isFinite(montant) || montant <= 0) {
      erreurs.montant = 'Le montant doit être supérieur à 0.';
    }
    if (!donnees.echeance) erreurs.echeance = 'Choisis une date d’échéance.';
    return erreurs;
  }

  // ----- Ouvrir / fermer -----
  function ouvrir(facture = null, dateParDefaut = new Date()) {
    enCours = facture;
    afficherErreurs({});

    el.titre.textContent = facture ? 'Modifier la facture' : 'Nouvelle facture';
    el.bouton.textContent = facture ? 'Enregistrer' : 'Ajouter';
    el.supprimer.hidden = !facture; // on ne supprime qu'une facture existante

    el.nom.value = facture?.nom ?? '';
    el.montant.value = facture ? String(facture.montant).replace('.', ',') : '';
    el.echeance.value = facture?.echeance ?? versTexte(dateParDefaut);
    el.recurrente.checked = facture?.recurrente ?? false;
    el.note.value = facture?.note ?? '';
    categorieChoisie = facture?.categorie ?? 'Autre';
    dessinerCategories();

    el.meta.textContent = facture ? historique(facture) : '';

    el.corps.classList.add('ouvert');
    el.panneau.setAttribute('aria-hidden', 'false');
    setTimeout(() => el.nom.focus(), 250);
  }

  function fermer() {
    el.corps.classList.remove('ouvert');
    el.panneau.setAttribute('aria-hidden', 'true');
    enCours = null;
  }

  function historique(facture) {
    const cree = new Date(facture.cree_le);
    const heure = cree.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const lignes = [`Créée le ${dateCourte(versTexte(cree))} à ${heure}`];
    if (facture.payee_le) lignes.push(`Payée le ${dateCourte(facture.payee_le)}`);
    if (facture.cree_par_pod) lignes.push(`Par le Pod ${facture.cree_par_pod}`);
    return lignes.join('\n');
  }

  // ----- Envoi -----
  async function enregistrer(evenement) {
    evenement.preventDefault();

    const donnees = {
      nom: el.nom.value,
      montant: el.montant.value.trim(),
      echeance: el.echeance.value,
      categorie: categorieChoisie,
      recurrente: el.recurrente.checked,
      note: el.note.value,
    };

    const erreurs = verifier(donnees);
    afficherErreurs(erreurs);
    if (Object.keys(erreurs).length > 0) return;

    el.bouton.disabled = true;
    try {
      const facture = enCours
        ? await api.modifier(enCours.id, donnees)
        : await api.ajouter(donnees);
      fermer();
      quandEnregistre(facture);
    } catch (erreur) {
      // Erreurs renvoyées par le serveur (400) ou problème réseau
      afficherErreurs(Object.keys(erreur.details || {}).length
        ? erreur.details
        : { nom: 'Enregistrement impossible. Réessaie.' });
    } finally {
      el.bouton.disabled = false;
    }
  }

  // ----- Événements -----
  el.formulaire.addEventListener('submit', enregistrer);
  el.supprimer.addEventListener('click', () => {
    const facture = enCours;
    fermer();
    quandSupprime(facture);
  });
  el.fermer.addEventListener('click', fermer);
  el.voile.addEventListener('click', fermer);
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') fermer();
  });
  // Efface l'erreur d'un champ dès qu'on le corrige
  el.formulaire.addEventListener('input', e => {
    const champ = e.target.closest('[data-champ]');
    if (!champ) return;
    champ.classList.remove('champ--erreur');
    champ.querySelector('.champ__erreur').textContent = '';
  });

  return { ouvrir, fermer };
}
