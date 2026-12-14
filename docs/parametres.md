# Paramètres de configuration

## Les paramètres

| Paramètre | Valeur | Où le changer |
|---|---|---|
| Nom de la base | `billcare` | `k8s/db/configmap.yaml` |
| Adresse de la base | `db-service` | `k8s/db/configmap.yaml` |
| Port de la base | `5432` | `k8s/db/configmap.yaml` |
| Utilisateur de la base | `app` | `k8s/db/secret.yaml` |
| Mot de passe de la base | `motdepasse-test` | `k8s/db/secret.yaml` |
| Taille du disque de la base | `1Gi` | `k8s/db/pvc.yaml` |
| Données de départ | 3 factures | `k8s/db/configmap-init.yaml` |
| Image de l'app | `aureliamarie/billcare-web:1.2` (Docker Hub) | `k8s/web/deployment.yaml` |
| Nombre de pods de l'app | `2` | `k8s/web/deployment.yaml` |
| Port de l'app | `3000` | `k8s/web/deployment.yaml` |
| Port d'accès externe (NodePort) | `30080` | `k8s/web/service-web.yaml` |
| Réseau du cluster (CNI) | `calico` | commande `minikube start --cni=...` (voir [installation.md](installation.md)) |
| Image du tunnel Internet | `cloudflare/cloudflared:2026.12.0` | `k8s/internet/cloudflared.yaml` |
| Accès depuis Internet | optionnel, hors cahier | voir la section « Accès Internet » ci-dessous |

> Le mot de passe est visible dans Git. C'est accepté pour ce projet de test, pas en production.

## Appliquer un changement

Après avoir modifié un fichier :

```powershell
kubectl apply -n projet-k8s -f <le fichier modifié>
```

Pour un changement dans le Secret ou la ConfigMap, redémarrer l'app :

```powershell
kubectl rollout restart deployment/billcare-web -n projet-k8s
```

## Accès Internet

Le tunnel Cloudflare est optionnel et hors cahier. **L'application n'a pas d'authentification** : sur Internet, n'importe qui peut consulter, ajouter et supprimer des factures.

Pour arrêter l'accès public sans supprimer le tunnel :

```powershell
kubectl scale deployment/cloudflared --replicas=0 -n projet-k8s
```

Pour le relancer :

```powershell
kubectl scale deployment/cloudflared --replicas=1 -n projet-k8s
```

## Version du tunnel

L'image du tunnel est fixée à `cloudflare/cloudflared:2026.12.0` dans `k8s/internet/cloudflared.yaml`, pour que le déploiement soit toujours le même.
Pour passer à une version plus récente, changer ce numéro dans le fichier, puis relancer `kubectl apply -f k8s/internet/cloudflared.yaml`.

## Adapter à un autre environnement

**Changer le mot de passe**
Modifier `k8s/db/secret.yaml` avant le premier déploiement.
Si la base existe déjà, il faut supprimer le namespace et redéployer : les données sont perdues.

**Avoir plus ou moins de pods pour l'app**
Changer `replicas` dans `k8s/web/deployment.yaml`.

**Changer le port d'accès**
Changer `nodePort` dans `k8s/web/service-web.yaml` (valeur entre 30000 et 32767).

**Utiliser un cluster dans le cloud**
- Dans `k8s/web/service-web.yaml`, remplacer `NodePort` par `LoadBalancer` et supprimer la ligne `nodePort`.
- Rien à changer pour l'image : elle est déjà sur Docker Hub.

**Utiliser un autre cluster que minikube**
Le cluster doit appliquer les NetworkPolicy (avec Calico, par exemple). Sinon la base n'est pas protégée.
