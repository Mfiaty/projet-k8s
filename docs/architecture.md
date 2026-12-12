# Architecture

## Schéma

```mermaid
flowchart TB
    U["👤 Utilisateur sur le PC<br/>(navigateur)"]
    I["🌍 Utilisateur sur Internet<br/>(navigateur)"]
    CF["Cloudflare<br/>https://….trycloudflare.com"]

    subgraph K["Cluster minikube — namespace projet-k8s"]
        T["Pod cloudflared<br/>(tunnel)"]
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
    I -->|HTTPS| CF
    CF ==>|tunnel chiffré| T
    T --> SW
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

- Depuis le PC, on entre par **web-service** (NodePort).
- Depuis Internet, on entre en **HTTPS** par **Cloudflare**, qui renvoie vers **web-service** grâce au pod **cloudflared**.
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

## HTTPS et accès depuis Internet

L'app est accessible depuis Internet en **HTTPS** grâce à un tunnel Cloudflare (`k8s/internet/cloudflared.yaml`).

- Le pod **cloudflared** ouvre une connexion **sortante** et chiffrée vers Cloudflare.
- Aucun port n'est à ouvrir sur la box ou le PC.
- Cloudflare donne une adresse publique `https://….trycloudflare.com` avec un **vrai certificat**.
- L'adresse change à chaque redémarrage du pod cloudflared.

Les autres protections :

- la base **non exposée** à l'extérieur (ClusterIP) ;
- les **NetworkPolicy** : seule l'app peut parler à la base ;
- le mot de passe dans un **Secret**, pas dans le code ;
- les pods lancés **sans droits administrateur** et avec des fichiers en **lecture seule**.

Limite : depuis le PC (`minikube service`), l'accès reste en HTTP. Le trafic ne sort pas du PC.
