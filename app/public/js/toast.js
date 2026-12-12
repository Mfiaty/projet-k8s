// =========================================================
// toast.js — petit message temporaire en bas de l'écran,
// avec un bouton d'action (ici « Annuler »).
// =========================================================

export function creerToast() {
  const el = {
    toast:  document.getElementById('toast'),
    texte:  document.getElementById('toast-texte'),
    action: document.getElementById('toast-action'),
  };

  let minuteur = null;
  let quandAction = null;
  let quandFin = null;

  // Affiche le message pendant "duree" millisecondes.
  // - si on clique sur le bouton : quandAction() est appelé
  // - sinon, à la fin du délai : quandFin() est appelé
  function afficher(texte, options = {}) {
    terminer(); // un seul message à la fois : on termine le précédent

    el.texte.textContent = texte;
    el.action.textContent = options.libelle ?? 'Annuler';
    quandAction = options.quandAction ?? null;
    quandFin = options.quandFin ?? null;

    el.toast.classList.add('toast--visible');
    minuteur = setTimeout(terminer, options.duree ?? 5000);
  }

  // Fin normale du message (délai écoulé ou nouveau message)
  function terminer() {
    if (!minuteur) return;
    clearTimeout(minuteur);
    minuteur = null;
    el.toast.classList.remove('toast--visible');
    const fin = quandFin;
    quandAction = quandFin = null;
    if (fin) fin();
  }

  // Clic sur « Annuler »
  el.action.addEventListener('click', () => {
    if (!minuteur) return;
    clearTimeout(minuteur);
    minuteur = null;
    el.toast.classList.remove('toast--visible');
    const action = quandAction;
    quandAction = quandFin = null;
    if (action) action();
  });

  return { afficher, terminer };
}
