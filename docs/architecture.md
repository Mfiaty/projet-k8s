# Architecture

## Schéma

```mermaid
flowchart TB
    U["👤 Utilisateur sur le PC<br/>(navigateur)"]
    I["🌍 Utilisateur sur Internet<br/>(navigateur)"]
    CF["Cloudflare<br/>https://….trycloudflare.com"]

    subgraph K["Cluster minikube — namespace projet-k8s"]
        T["Pod cloudflared<br/>(tunnel, optionnel)"]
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
- Depuis Internet (optionnel), on entre en **HTTPS** par **Cloudflare**, qui renvoie vers **web-service** grâce au pod **cloudflared**.
- **web-service** répartit les requêtes entre les **2 pods de l'app**.
- L'app parle à la base par **db-service** (ClusterIP) : la base n'est **pas joignable de l'extérieur**.
- Les données sont sur le disque **db-pvc** : elles restent si le pod de la base redémarre.
- Le **Secret** et la **ConfigMap** donnent à l'app et à la base leurs informations de connexion.

## Sécurité réseau (NetworkPolicy)

| Règle | Effet |
|---|---|
| `tout-refuser-par-defaut` | Aucun pod n'accepte de connexion par défaut |
| `autoriser-acces-web` | Les pods de l'app acceptent les connexions sur le port 3000 |
| `base-uniquement-depuis-app` | La base accepte seulement les pods de l'app, sur le port 5432 |

Ces règles ne s'appliquent que si le cluster utilise Calico (voir [installation.md](installation.md)).

## Accès depuis Internet (optionnel)

- Le pod **cloudflared** ouvre une connexion **sortante** et chiffrée vers Cloudflare : aucun port à ouvrir sur la box ou le PC.
- Cloudflare donne une adresse publique `https://….trycloudflare.com` avec un certificat valide.
- L'adresse change à chaque redémarrage du pod.
- **Attention** : l'application n'a pas d'authentification. Le tunnel la rend accessible à tout le monde, et les routes d'ajout et de suppression sont ouvertes.

## Protections en place

- La base n'est **pas exposée** à l'extérieur (ClusterIP).
- Les **NetworkPolicy** limitent l'accès à la base aux seuls pods de l'app.
- Le mot de passe est dans un **Secret**, pas dans le code de l'app.
- Le pod **cloudflared** tourne avec un utilisateur non administrateur, un système de fichiers en lecture seule et sans capacités système superflues.

Limite : depuis le PC (`minikube service`), l'accès reste en HTTP, et le trafic ne sort pas du PC.
