# Guide de maintenance

## Voir l'état

```powershell
kubectl get pods -n projet-k8s
```

Tous les pods doivent être `Running`.

## Voir les logs

App :

```powershell
kubectl logs -n projet-k8s deploy/billcare-web
```

Base :

```powershell
kubectl logs -n projet-k8s deploy/db
```

## Redémarrer

App :

```powershell
kubectl rollout restart deployment/billcare-web -n projet-k8s
```

Base :

```powershell
kubectl rollout restart deployment/db -n projet-k8s
```

Les données sont gardées.

## Changer le nombre de pods de l'app

```powershell
kubectl scale deployment/billcare-web -n projet-k8s --replicas=3
```

## Mettre à jour l'app

1. Modifier le code dans `app/`.
2. Construire et publier la nouvelle version (exemple : `1.3`) :

```powershell
cd app
docker build -t aureliamarie/billcare-web:1.3 .
docker push aureliamarie/billcare-web:1.3
cd ..
```

Pour publier, il faut être connecté au compte Docker Hub `aureliamarie` dans Docker Desktop.

3. Dans `k8s/web/deployment.yaml`, remplacer `1.2` par `1.3` (2 endroits : `image` et `APP_VERSION`).
4. Déployer :

```powershell
kubectl apply -f k8s/web/deployment.yaml
```

Pour revenir à la version d'avant :

```powershell
kubectl rollout undo deployment/billcare-web -n projet-k8s
```

## Sauvegarder la base

```powershell
$pod = kubectl get pod -n projet-k8s -l app=db -o jsonpath='{.items[0].metadata.name}'
kubectl exec -n projet-k8s $pod -- pg_dump -U app -d billcare --clean --if-exists -f /tmp/sauvegarde.sql
kubectl cp "projet-k8s/${pod}:/tmp/sauvegarde.sql" sauvegarde.sql
```

Le fichier `sauvegarde.sql` est créé dans le dossier courant.

## Restaurer la base

```powershell
$pod = kubectl get pod -n projet-k8s -l app=db -o jsonpath='{.items[0].metadata.name}'
kubectl cp sauvegarde.sql "projet-k8s/${pod}:/tmp/sauvegarde.sql"
kubectl exec -n projet-k8s $pod -- psql -U app -d billcare -f /tmp/sauvegarde.sql
```

Attention : cela remplace les données actuelles.

## Problèmes fréquents

| Problème | Solution |
|---|---|
| Un pod est en `CrashLoopBackOff` | Lire ses logs |
| Pod en `ErrImagePull` | Vérifier que la version existe sur Docker Hub et qu'elle est écrite pareil dans `deployment.yaml` |
| Base pleine | Sauvegarder, augmenter `storage` dans `k8s/db/pvc.yaml`, tout supprimer, redéployer, restaurer |
| Message `tar: removing leading '/'` | Normal, ce n'est pas une erreur |
| minikube arrêté après un redémarrage du PC | `minikube start` |
