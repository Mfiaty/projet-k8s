// =========================================================
// format.js — fonctions utilitaires (montants, dates, statut)
// Aucune ne touche à la page : elles prennent une valeur
// et renvoient un résultat, ce qui les rend faciles à tester.
// =========================================================

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin',
              'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MOIS_COURTS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin',
                     'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const UN_JOUR = 24 * 60 * 60 * 1000;

// 430.5 -> "430,50 €"
export function euros(montant) {
  return montant.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
}

// "2026-12-05" -> Date (à minuit, heure locale)
export function versDate(texte) {
  const [annee, mois, jour] = texte.split('-').map(Number);
  return new Date(annee, mois - 1, jour);
}

// "2026-12-05" -> "5 déc."
export function dateCourte(texte) {
  const d = versDate(texte);
  return `${d.getDate()} ${MOIS_COURTS[d.getMonth()]}`;
}

// Date du 1er du mois -> "décembre 2026"
export function nomDuMois(date) {
  return `${MOIS[date.getMonth()]} ${date.getFullYear()}`;
}

// Date du 1er du mois -> "2026-12" (format attendu par l'API)
export function cleDuMois(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

// Décale un mois : +1 pour le suivant, -1 pour le précédent
export function decalerMois(date, nombre) {
  return new Date(date.getFullYear(), date.getMonth() + nombre, 1);
}

function aujourdhui() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

// Statut d'une facture, calculé à partir de sa date d'échéance.
// Renvoie { type, texte } : type = 'payee' | 'retard' | 'bientot' | 'normal'
export function statut(facture) {
  if (facture.payee) {
    return {
      type: 'payee',
      texte: facture.payee_le ? `Payée le ${dateCourte(facture.payee_le)}` : 'Payée',
    };
  }
  const jours = Math.round((versDate(facture.echeance) - aujourdhui()) / UN_JOUR);
  if (jours < 0)   return { type: 'retard',  texte: `En retard · ${dateCourte(facture.echeance)}` };
  if (jours === 0) return { type: 'bientot', texte: `Aujourd’hui · ${facture.categorie}` };
  if (jours <= 3)  return { type: 'bientot', texte: `Dans ${jours} j · ${facture.categorie}` };
  return { type: 'normal', texte: `${dateCourte(facture.echeance)} · ${facture.categorie}` };
}

// Totaux d'une liste de factures
export function totaux(factures) {
  const total = factures.reduce((somme, f) => somme + f.montant, 0);
  const paye = factures.filter(f => f.payee).reduce((somme, f) => somme + f.montant, 0);
  const retards = factures.filter(f => statut(f).type === 'retard').length;
  return { total, paye, reste: total - paye, retards };
}

// Date -> "2026-12-05" (format des champs date et de l'API)
export function versTexte(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

// Catégorie -> couleur CSS ("Énergie" -> "var(--cat-energie)")
export function couleurCategorie(categorie) {
  const cle = categorie
    .normalize('NFD').replace(/[̀-ͯ]/g, '') // enlève les accents
    .toLowerCase();
  return `var(--cat-${cle}, var(--cat-autre))`;
}

// 3725 -> "1 h 2 min" (durée lisible à partir de secondes)
export function duree(secondes) {
  const j = Math.floor(secondes / 86400);
  const h = Math.floor((secondes % 86400) / 3600);
  const m = Math.floor((secondes % 3600) / 60);
  const s = secondes % 60;
  if (j) return `${j} j ${h} h`;
  if (h) return `${h} h ${m} min`;
  if (m) return `${m} min ${s} s`;
  return `${s} s`;
}

// "2026-07" -> "juil."
export function moisCourt(cle) {
  return MOIS_COURTS[Number(cle.slice(5, 7)) - 1];
}

// 1234.4 -> "1 234 €" (arrondi, pour les petits libellés)
export function eurosArrondis(montant) {
  return Math.round(montant).toLocaleString('fr-FR') + ' €';
}

// Date -> "5 décembre"
export function jourEtMois(date) {
  return `${date.getDate()} ${MOIS[date.getMonth()]}`;
}
