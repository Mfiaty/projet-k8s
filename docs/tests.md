# Plan de tests

Le projet est validé quand chaque test passe et a sa capture d'écran dans la doc.

| Test | Méthode | Résultat attendu | Responsable | Capture |
|---|---|---|---|---|
| Pods démarrés | `kubectl get pods -n projet-k8s` | Pods BDD et app en `Running` | Maelys | à faire |
| Accès externe | `minikube service web-service -n projet-k8s` ou IP de minikube + port 30080 dans le navigateur | L'app s'affiche | Maelys | à faire |
| Lecture et écriture | Ajouter, modifier, supprimer un élément | Les changements s'affichent et restent en base | Aurélia | à faire |
| Base non exposée | Tenter de joindre la base depuis l'extérieur du cluster | Connexion impossible | Aurélia | à faire |
| NetworkPolicy | Lancer un Pod de test et tenter de joindre `db-service` | Connexion refusée | Aurélia | à faire |
| Résilience | `kubectl delete pod` sur la BDD, puis relire les données | Pod recréé, données toujours présentes | Clementine | à faire |
| Reproductibilité | Redéployer de zéro en suivant uniquement le guide | Tout fonctionne sans aide | Clementine | à faire |
