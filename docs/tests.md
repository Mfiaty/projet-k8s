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
