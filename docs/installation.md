# Guide d'installation

## 1. Installer les outils

- Docker Desktop
- minikube
- kubectl
- Git

## 2. Récupérer le projet

```powershell
git clone https://github.com/Mfiaty/projet-k8s.git
cd projet-k8s
```

## 3. Démarrer le cluster

```powershell
minikube start --driver=docker --cni=calico
```

Vérifier :

```powershell
kubectl get nodes
```

Le nœud doit être `Ready`.

> Si le cluster existe déjà sans Calico, faire d'abord `minikube delete`.

## 4. L'image de l'app

L'image est sur Docker Hub : `aureliamarie/billcare-web:1.2`.
Kubernetes la télécharge tout seul à l'étape 5. Rien à faire.

## 5. Déployer

Lancer ces commandes dans cet ordre :

```powershell
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/db/
kubectl wait --for=condition=ready pod -l app=db -n projet-k8s --timeout=120s
kubectl apply -f k8s/web/
kubectl apply -f k8s/networkpolicy.yaml
```

## 6. Vérifier

```powershell
kubectl get pods -n projet-k8s
```

Les 3 pods doivent être `Running`.

## 7. Ouvrir l'app

```powershell
minikube service web-service -n projet-k8s
```

Le navigateur s'ouvre sur l'app.
Laisser le terminal ouvert pendant l'utilisation.

## 8. Ouvrir l'app depuis Internet (HTTPS)

```powershell
kubectl apply -f k8s/internet/cloudflared.yaml
```

Attendre 10 secondes, puis afficher l'adresse publique :

```powershell
kubectl logs -n projet-k8s deploy/cloudflared | Select-String trycloudflare
```

Ouvrir l'adresse `https://….trycloudflare.com` dans n'importe quel navigateur, même sur un téléphone.

## 9. Tout supprimer

```powershell
kubectl delete namespace projet-k8s
```

Attention : cela efface aussi les données.

## En cas de problème

| Problème | Solution |
|---|---|
| Pod de l'app en `ErrImagePull` | Vérifier la connexion Internet, puis `kubectl rollout restart deployment/billcare-web -n projet-k8s` |
| Pod de l'app pas prêt | Attendre que la base démarre |
| Page inaccessible | Utiliser `minikube service` (étape 7) |
