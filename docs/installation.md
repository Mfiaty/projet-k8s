# Guide d'installation

Ce guide permet de déployer le projet complet sur un cluster minikube neuf, en partant de zéro.

## 0. Prérequis

- Windows 10 ou 11 (testé sur Windows 11 Famille, sans Hyper-V)
- Docker Desktop, avec le backend **WSL2** activé
- WSL installé : `wsl --install` dans PowerShell en administrateur, puis redémarrage du PC si demandé
- minikube, kubectl et Git

Vérification :

```powershell
docker version
minikube version
kubectl version --client
git --version
```

Chaque commande doit afficher une version sans erreur. Si `docker version` affiche « cannot connect to the Docker daemon », ouvre Docker Desktop et attends que le moteur soit prêt (« Engine running »).

## 1. Installer les outils

Dans PowerShell en administrateur :

```powershell
winget install Docker.DockerDesktop
winget install Kubernetes.minikube
winget install Kubernetes.kubectl
winget install Git.Git
```

Ferme et rouvre PowerShell après l'installation, pour que les commandes soient reconnues.

## 2. Récupérer le projet

```powershell
git clone https://github.com/Mfiaty/projet-k8s.git
cd projet-k8s
```

## 3. Démarrer le cluster avec Calico

Le cluster doit utiliser Calico. Sans lui, minikube n'applique pas les NetworkPolicy et la règle « seule l'app peut joindre la base » ne bloque rien.

```powershell
minikube start --driver=docker --cni=calico
kubectl get nodes
kubectl get pods -n kube-system -l k8s-app=calico-node
```

Ce qu'il faut voir :
- le nœud `minikube` est en `Ready` ;
- le pod `calico-node-...` est en `1/1 Running`.

Le premier démarrage peut prendre plusieurs minutes, le temps de télécharger les images de Calico. Si `calico-node` reste en `Init:0/3` pendant plus de 10 minutes, voir la section « En cas de problème ».

> Si un cluster existe déjà sans Calico, il faut le supprimer avant : `minikube delete`, puis la commande ci-dessus.

## 4. L'image de l'application

L'application est publiée sur Docker Hub : `aureliamarie/billcare-web:1.2`.

Kubernetes la télécharge tout seul au déploiement : il n'y a rien à faire.

Pour reconstruire l'image toi-même (facultatif, seulement si l'application change), depuis le dossier `app/` :

```powershell
cd app
docker build -t aureliamarie/billcare-web:1.2 .
docker login
docker push aureliamarie/billcare-web:1.2
cd ..
```

La publication demande d'être connecté au compte Docker Hub du projet. Un membre qui n'a pas ce compte peut seulement utiliser l'image existante.

## 5. Déployer les ressources

Lance ces commandes dans cet ordre, depuis la racine du projet :

```powershell
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/db/
kubectl wait --for=condition=ready pod -l app=db -n projet-k8s --timeout=180s
kubectl apply -f k8s/web/
kubectl apply -f k8s/networkpolicy.yaml
```

Ordre logique :
1. le namespace, qui contient tout le reste ;
2. la base : Secret, ConfigMaps (dont le script `init.sql`), PVC, Deployment et Service ;
3. on attend que la base soit prête, car l'application s'y connecte au démarrage ;
4. l'application et son Service web ;
5. les règles réseau, appliquées en dernier.

## 6. Vérifier le déploiement

```powershell
kubectl get pods -n projet-k8s
kubectl get svc -n projet-k8s
```

Ce qu'il faut voir :
- un pod `db-...` en `1/1 Running` ;
- deux pods `billcare-web-...` en `1/1 Running` ;
- `db-service` en `ClusterIP`, port 5432 ;
- `web-service` en `NodePort`, port 3000 pour le port interne et 30080 pour le port externe.

Pour vérifier que le script d'initialisation a bien créé les tables :

```powershell
kubectl logs -l app=db -n projet-k8s | Select-String "CREATE|ERROR"
```

Tu dois voir des lignes `CREATE TABLE` et aucune ligne `ERROR`.

## 7. Ouvrir l'application

```powershell
minikube service web-service -n projet-k8s
```

Le navigateur s'ouvre sur l'application, qui doit afficher la liste des factures.

> Sous Windows avec le driver Docker, cette commande garde un tunnel ouvert : **laisse le terminal ouvert** pendant toute la durée de l'utilisation. Si tu le fermes, l'adresse ne répond plus.

Pour seulement récupérer l'adresse :

```powershell
minikube service web-service -n projet-k8s --url
```

## 8. Accès depuis Internet (facultatif, hors cahier)

Cette étape ajoute un tunnel Cloudflare pour ouvrir l'application en HTTPS depuis n'importe quel navigateur. Elle n'est pas demandée par le cahier et doit être validée par le groupe.

```powershell
kubectl apply -f k8s/internet/cloudflared.yaml
```

Attends une dizaine de secondes, puis récupère l'adresse publique :

```powershell
kubectl logs -n projet-k8s deploy/cloudflared | Select-String trycloudflare
```

L'adresse `https://....trycloudflare.com` change à chaque redémarrage du tunnel.

## facultatif, hors cahier

Cette étape ouvre l'application sur Internet en HTTPS. **Attention** : l'application n'a pas d'authentification.
Quiconque connaît l'adresse peut consulter, ajouter et supprimer des factures. À n'activer qu'avec l'accord du groupe.

```powershell
kubectl apply -f k8s/internet/cloudflared.yaml
kubectl logs -n projet-k8s deploy/cloudflared | Select-String trycloudflare
```

Pour arrêter l'accès public :

```powershell
kubectl scale deployment/cloudflared --replicas=0 -n projet-k8s
```

## 9. Tester l'application

Les tests à faire et leurs responsables sont décrits dans [tests.md](tests.md). Les commandes et résultats sont dans [resultats-tests.md](resultats-tests.md).

## 10. Tout supprimer

Pour supprimer le projet du cluster (les données de la base sont effacées) :

```powershell
kubectl delete namespace projet-k8s
```

Pour repartir d'un cluster complètement neuf :

```powershell
minikube delete
```

## En cas de problème

| Problème | Solution |
|---|---|
| `calico-node` reste en `Init:0/3` | Vérifier la connexion : `docker pull quay.io/calico/cni:v3.32.2`. Si le pull réussit, charger l'image dans minikube : `minikube image load quay.io/calico/cni:v3.32.2`, puis `minikube image load quay.io/calico/node:v3.32.2` |
| `calico-node` reste bloqué malgré tout | Recréer le cluster avec `minikube delete` puis `minikube start --driver=docker --cni=calico`. Si ça persiste, le groupe doit tester `--cni=cilium` et harmoniser le choix |
| `docker version` ne répond pas | Ouvrir Docker Desktop et attendre « Engine running » |
| Pod de l'app en `ErrImagePull` | Vérifier la connexion Internet, puis `kubectl rollout restart deployment/billcare-web -n projet-k8s` |
| Pod de l'app pas prêt | Attendre que la base démarre, puis vérifier `kubectl logs -l app=web -n projet-k8s --tail=30` |
| Page inaccessible | Vérifier que le terminal de `minikube service` est toujours ouvert, ou relancer la commande de l'étape 7 |
| `kubectl` n'arrive pas à joindre le cluster | Relancer `minikube start --driver=docker --cni=calico` |
