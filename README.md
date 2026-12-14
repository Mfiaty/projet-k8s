# Projet Docker & Kubernetes

Déploiement d'une application web NodeJS connectée à PostgreSQL sur un cluster minikube.

## Contrat d'interface

| Élément | Valeur |
|---|---|
| Namespace | `projet-k8s` |
| Service BDD | `db-service`, port 5432 (ClusterIP) |
| Secret | `db-secret` : `DB_USER`, `DB_PASSWORD` |
| ConfigMap | `db-config` : `DB_NAME`, `DB_HOST=db-service`, `DB_PORT=5432` |
| Labels | BDD : `app: db` ; app : `app: web` |
| Image app | `billcare-web:1.2` (construite localement, chargée dans minikube) |
| Port app | 3000 |
| Service web | `web-service`, NodePort |
| NodePort | 30080 |
| ConfigMap init | `db-init` : contient `init.sql`, utilisée uniquement par le Deployment BDD |

Ces noms sont fixés et ne changent plus.

## Structure

```
app/            Code source de l'app NodeJS et Dockerfile
k8s/namespace.yaml
k8s/networkpolicy.yaml
k8s/db/         Deployment, Secret, ConfigMaps (dont le script init.sql), PVC et Service de la BDD
k8s/web/        Deployment et Service web de l'app
k8s/internet/   Tunnel Cloudflare pour l'accès HTTPS depuis Internet (optionnel, hors cahier)
docs/           Guides d'installation, paramètres, utilisateur et maintenance
```

## Environnement

Docker Desktop (backend WSL2 sous Windows) et minikube.

```powershell
minikube start --driver=docker --cni=calico
kubectl get nodes
kubectl get pods -n kube-system -l k8s-app=calico-node
```

Le nœud doit afficher `Ready` et `calico-node` doit être en `1/1 Running`.

Calico est **obligatoire** : le réseau par défaut de minikube n'applique pas les NetworkPolicy.
Si le cluster a déjà été créé sans Calico : `minikube delete` puis la commande ci-dessus.

## Construire et charger l'image de l'app

L'image n'est pas téléchargée depuis Docker Hub : elle est construite sur ton PC, puis copiée dans minikube.

```powershell
cd app
docker build -t billcare-web:1.2 .
minikube image load billcare-web:1.2
minikube image ls | Select-String billcare
cd ..
```

La dernière commande doit afficher `billcare-web:1.2`.
Après un `minikube delete`, il faut refaire ces étapes.

## Workflow

- Une branche par personne (`bdd`, `app`, `expo-doc`).
- Une Pull Request relue par une autre personne avant chaque merge sur `main`.
- Les fichiers Kubernetes se déploient dans cet ordre : namespace, Secret et ConfigMaps (`db-config`, `db-init`), PVC, Deployment BDD, service-db, Deployment de l'app, service-web, NetworkPolicy.

```powershell
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/db/
kubectl wait --for=condition=ready pod -l app=db -n projet-k8s --timeout=120s
kubectl apply -f k8s/web/
kubectl apply -f k8s/networkpolicy.yaml
minikube service web-service -n projet-k8s --url
```

`minikube service` doit rester ouvert dans son terminal pendant l'utilisation sous Windows avec le driver Docker.

## Documentation

- [Guide d'installation](docs/installation.md)
- [Paramètres](docs/parametres.md)
- [Architecture](docs/architecture.md)
- [Guide utilisateur](docs/guide-utilisateur.md)
- [Guide de maintenance](docs/maintenance.md)
