# Plan de tests

Les tests ont été faits sur un cluster minikube **neuf**, en suivant uniquement [le guide d'installation](installation.md).
Le détail des commandes et des résultats est dans [resultats-tests.md](resultats-tests.md).

| Test | Méthode | Résultat attendu | Responsable | Résultat | Capture |
|---|---|---|---|---|---|
| Pods démarrés | `kubectl get pods -n projet-k8s` | Pods BDD et app en `Running` | Maelys | ✅ | [04](captures/04-pods-demarres.png) |
| Accès externe | `minikube service web-service -n projet-k8s` | L'app s'affiche | Maelys | ✅ | [05 terminal](captures/05-acces-externe-terminal.png), [05 navigateur](captures/05-acces-externe-navigateur.png) |
| Lecture et écriture | Ajouter, modifier, supprimer un élément | Les changements s'affichent et restent en base | Aurélia | ✅ | [06 terminal](captures/06-lecture-ecriture.png), [06 navigateur](captures/06-lecture-ecriture-navigateur.png) |
| Base non exposée | Tenter de joindre la base depuis l'extérieur du cluster | Connexion impossible | Aurélia | ✅ | [07](captures/07-base-non-exposee.png) |
| NetworkPolicy | Lancer un Pod de test et tenter de joindre `db-service` | Connexion refusée | Aurélia | ✅ | [08](captures/08-networkpolicy.png) |
| Résilience | `kubectl delete pod` sur la BDD, puis relire les données | Pod recréé, données toujours présentes | Clementine | ✅ | [09](captures/09-resilience.png) |
| Reproductibilité | Redéployer de zéro en suivant uniquement le guide | Tout fonctionne sans aide | Clementine | ✅ | [01](captures/01-cluster.png), [02](captures/02-image-docker.png), [03](captures/03-deploiement.png) |

## Tests en plus

| Test | Résultat | Capture |
|---|---|---|
| L'app reçoit les variables de connexion (ConfigMap + Secret) | ✅ | [10](captures/10-variables-app.png) |
| Accès depuis Internet en HTTPS (tunnel Cloudflare) | ✅ | [11 terminal](captures/11-internet-https-terminal.png), [11 navigateur](captures/11-internet-https-navigateur.png) |

## Les captures

### 1. Cluster minikube avec Calico
![Cluster](captures/01-cluster.png)

### 2. Construction de l'image Docker

L'image a ensuite été publiée sur Docker Hub (`aureliamarie/billcare-web:1.2`). Cette étape sert seulement pour une nouvelle version.
![Image Docker](captures/02-image-docker.png)

### 3. Déploiement des fichiers YAML

Kubernetes télécharge l'image depuis Docker Hub (`Successfully pulled image`).
![Déploiement](captures/03-deploiement.png)

### 4. Pods démarrés
![Pods démarrés](captures/04-pods-demarres.png)

### 5. Accès externe
![Accès externe - terminal](captures/05-acces-externe-terminal.png)
![Accès externe - navigateur](captures/05-acces-externe-navigateur.png)

### 6. Lecture et écriture
![Lecture et écriture - terminal](captures/06-lecture-ecriture.png)
![Lecture et écriture - navigateur](captures/06-lecture-ecriture-navigateur.png)

### 7. Base non exposée
![Base non exposée](captures/07-base-non-exposee.png)

### 8. NetworkPolicy
![NetworkPolicy](captures/08-networkpolicy.png)

### 9. Résilience
![Résilience](captures/09-resilience.png)

### 10. Variables de connexion de l'app
![Variables](captures/10-variables-app.png)

### 11. Accès depuis Internet en HTTPS
![Internet - terminal](captures/11-internet-https-terminal.png)
![Internet - navigateur](captures/11-internet-https-navigateur.png)
