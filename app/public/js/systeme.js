// =========================================================
// systeme.js — affichage de l'écran Système
// Montre ce que Kubernetes fait : quel Pod répond, depuis quand,
// d'où vient la configuration, quels Pods ont créé les factures.
// =========================================================

import { creer } from './dom.js';
import { duree } from './format.js';

const el = {
  pod:     document.getElementById('sys-pod'),
  uptime:  document.getElementById('sys-uptime'),
  version: document.getElementById('sys-version'),
  node:    document.getElementById('sys-node'),
  memoire: document.getElementById('sys-memoire'),
  base:    document.getElementById('sys-base'),
  config:  document.getElementById('sys-config'),
  pods:    document.getElementById('sys-pods'),
};

// Une ligne de tableau : intitulé + valeur (+ étiquette facultative)
function ligne(intitule, valeur, etiquette) {
  const tr = creer('tr');
  const td = creer('td');
  td.append(valeur instanceof Node ? valeur : String(valeur));
  if (etiquette) td.append(etiquette);
  tr.append(creer('th', '', intitule), td);
  return tr;
}

// Étiquette « ConfigMap » ou « Secret » : d'où vient la variable dans Kubernetes
function source(type) {
  return type === 'secret'
    ? creer('span', 'source source--secret', 'Secret')
    : creer('span', 'source source--configmap', 'ConfigMap');
}

export function afficherSysteme(s) {
  el.pod.textContent = s.pod;
  el.uptime.textContent = duree(s.uptime_s);
  el.version.textContent = s.version;
  el.node.textContent = s.node;
  el.memoire.textContent = `${s.memoire_mo} Mo`;

  const b = s.base;
  const etat = creer('span', b.connectee ? 'ok' : 'ko', b.connectee ? '● connectée' : '● injoignable');
  el.base.replaceChildren(...(b.connectee
    ? [
        ligne('État', etat),
        ligne('Serveur', `PostgreSQL ${b.version}`),
        ligne('Latence', `${b.latence_ms} ms`),
        ligne('Factures stockées', b.factures),
        ligne('Taille de la base', b.taille),
        ligne('Hôte (Service)', `${s.config.DB_HOST}:${s.config.DB_PORT}`),
      ]
    : [ligne('État', etat), ligne('Erreur', b.erreur || 'inconnue')]));

  el.config.replaceChildren(
    ligne('DB_HOST', s.config.DB_HOST, source('configmap')),
    ligne('DB_PORT', s.config.DB_PORT, source('configmap')),
    ligne('DB_NAME', s.config.DB_NAME, source('configmap')),
    ligne('DB_USER', s.config.DB_USER, source('secret')),
    ligne('DB_PASSWORD', s.config.DB_PASSWORD, source('secret')),
  );

  const pods = b.par_pod || [];
  el.pods.replaceChildren(...(pods.length
    ? pods.map(p => ligne(
        p.pod === s.pod ? `${p.pod} (ce Pod)` : p.pod,
        `${p.nombre} facture${p.nombre > 1 ? 's' : ''}`,
      ))
    : [ligne('—', 'aucune facture')]));
}
