# Paramètres de configuration

## Les paramètres

| Paramètre | Valeur | Où le changer |
|---|---|---|
| Nom de la base | `billcare` | `k8s/db/configmap.yaml` |
| Adresse de la base | `db-service` | `k8s/db/configmap.yaml` |
| Port de la base | `5432` | `k8s/db/configmap.yaml` |
| Utilisateur | `app` | `k8s/db/secret.yaml` |
| Mot de passe | `motdepasse-test` | `k8s/db/secret.yaml` |
| Taille du disque de la base | `1Gi` | `k8s/db/pvc.yaml` |
| Image de l'app | `billcare-web:1.2` | `k8s/web/deployment.yaml` |
| Nombre de pods de l'app | `2` | `k8s/web/deployment.yaml` |
| Port de l'app | `3000` | `k8s/web/deployment.yaml` |
| Port d'accès externe | `30080` | `k8s/web/service-web.yaml` |
| Données de départ | 3 factures | `k8s/db/configmap-init.yaml` |

> Le mot de passe est visible dans Git. C'est accepté pour ce projet de test, pas en vrai.

## Appliquer un changement

Après avoir modifié un fichier :

```powershell
kubectl apply -f <le fichier modifié>
```

Pour un changement dans le Secret ou la ConfigMap, redémarrer l'app :

```powershell
kubectl rollout restart deployment/billcare-web -n projet-k8s
```

## Adapter à un autre environnement

**Changer le mot de passe**
Modifier `k8s/db/secret.yaml` avant le premier déploiement.
Si la base existe déjà, il faut tout supprimer et redéployer (les données sont perdues).

**Avoir plus de pods pour l'app**
Changer `replicas` dans `k8s/web/deployment.yaml`.

**Changer le port d'accès**
Changer `nodePort` dans `k8s/web/service-web.yaml` (entre 30000 et 32767).

**Utiliser un cluster dans le cloud**
- Dans `k8s/web/service-web.yaml`, remplacer `NodePort` par `LoadBalancer` et enlever la ligne `nodePort`.
- Mettre l'image sur Docker Hub au lieu de `minikube image load`.
- Mettre l'adresse complète de l'image dans `k8s/web/deployment.yaml`.

**Utiliser un autre cluster que minikube**
Le cluster doit gérer les NetworkPolicy (avec Calico par exemple). Sinon la base n'est pas protégée.
