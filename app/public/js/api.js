// =========================================================
// api.js — toutes les communications avec le serveur
// Le reste de l'app ne fait jamais de fetch() directement.
// =========================================================

async function requete(url, options = {}) {
  const reponse = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...options.headers },
  });
  if (reponse.status === 204) return null;
  const donnees = await reponse.json().catch(() => null);
  if (!reponse.ok) {
    const erreur = new Error(donnees?.erreur || `Erreur ${reponse.status}`);
    erreur.statut = reponse.status;
    erreur.details = donnees?.erreurs || {};
    throw erreur;
  }
  return donnees;
}

export const api = {
  info:      ()            => requete('/api/info'),
  sante:     ()            => requete('/health'),
  factures:  (mois)        => requete(`/api/factures?mois=${encodeURIComponent(mois)}`),
  ajouter:   (facture)     => requete('/api/factures', { method: 'POST', body: JSON.stringify(facture) }),
  modifier:  (id, champs)  => requete(`/api/factures/${id}`, { method: 'PUT', body: JSON.stringify(champs) }),
  // keepalive : la requête part même si on ferme l'onglet juste après
  supprimer: (id)          => requete(`/api/factures/${id}`, { method: 'DELETE', keepalive: true }),
};
