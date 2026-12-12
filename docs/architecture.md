# Architecture

## Schéma

```mermaid
flowchart TB
    U["👤 Utilisateur<br/>(navigateur)"]

    subgraph K["Cluster minikube — namespace projet-k8s"]
        SW["web-service<br/>NodePort 30080"]

        subgraph APP["Deployment billcare-web"]
            W1["Pod app 1<br/>NodeJS :3000"]
            W2["Pod app 2<br/>NodeJS :3000"]
        end

        SD["db-service<br/>ClusterIP 5432"]
        DB["Pod base<br/>PostgreSQL 16"]
        PVC[("db-pvc<br/>disque 1 Gi")]

        CM["ConfigMap db-config<br/>nom, hôte, port"]
        SE["Secret db-secret<br/>utilisateur, mot de passe"]
        INIT["ConfigMap db-init<br/>init.sql"]
    end

    U -->|HTTP| SW
    SW --> W1
    SW --> W2
    W1 --> SD
    W2 --> SD
    SD --> DB
    DB --- PVC

    CM -.-> APP
    SE -.-> APP
    CM -.-> DB
    SE -.-> DB
    INIT -.-> DB
```

Flèche pleine : trafic réseau.
Flèche en pointillés : configuration lue par le pod.

## Ce qu'il faut retenir

- L'utilisateur passe par **web-service** (NodePort), le seul point d'entrée.
- **web-service** répartit les requêtes entre les **2 pods de l'app**.
- L'app parle à la base par **db-service** (ClusterIP) : la base n'est **pas joignable de l'extérieur**.
- Les données sont sur le disque **db-pvc** : elles restent si le pod de la base redémarre.
- Le **Secret** et la **ConfigMap** donnent à l'app et à la base les infos de connexion.

## Sécurité réseau (NetworkPolicy)

| Règle | Effet |
|---|---|
| `tout-refuser-par-defaut` | Aucun pod n'accepte de connexion par défaut |
| `autoriser-acces-web` | Les pods de l'app acceptent les connexions sur le port 3000 |
| `base-uniquement-depuis-app` | La base accepte seulement les pods de l'app, sur le port 5432 |

## Pourquoi pas de HTTPS

L'app est servie en HTTP, pas en HTTPS. C'est un choix :

- Le projet tourne sur **minikube**, sur un seul PC, sans nom de domaine.
- Un vrai certificat HTTPS demande un **nom de domaine public**. On n'en a pas.
- Un certificat fait maison afficherait une **alerte de sécurité** dans le navigateur.

À la place, la sécurité repose sur :

- la base **non exposée** à l'extérieur (ClusterIP) ;
- les **NetworkPolicy** : seule l'app peut parler à la base ;
- le mot de passe dans un **Secret**, pas dans le code ;
- l'app lancée **sans droits administrateur** et avec des fichiers en **lecture seule**.

En production, on ajouterait HTTPS avec :

- un **Ingress** devant `web-service` ;
- un certificat gratuit **Let's Encrypt** obtenu automatiquement par **cert-manager**.
