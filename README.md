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
| Image app | `billcare-web:1.0` |
| Port app | 3000 |
| Service web | `web-service`, NodePort |
| NodePort | 30080 |
| ConfigMap |db-init elle contient init.sql, utilisée uniquement par le Deployment BDD

Ces noms sont fixés et ne changent plus.

## Structure

```
app/            Code source de l'app NodeJS et Dockerfile
k8s/namespace.yaml
k8s/networkpolicy.yaml
k8s/db/         Deployment, Secret, ConfigMap, PVC, Service et init.sql de la BDD
k8s/web/        Deployment et Service web de l'app
docs/           Guides d'installation, paramètres, utilisateur et maintenance
```

## Environnement

Docker Desktop (backend WSL2 sous Windows) et minikube, même version chez les trois membres.

```powershell
minikube start --driver=docker --cni=calico
kubectl get nodes
```

Le noeud doit afficher `Ready`.

## Workflow

- Une branche par personne (`bdd`, `app`, `expo-doc`).
- Une Pull Request relue par une autre personne avant chaque merge sur `main`.
- Les fichiers Kubernetes se déploient dans cet ordre : namespace, Secret et ConfigMap, PVC, Deployment BDD, service-db, Deployment de l'app, service-web, NetworkPolicy.
