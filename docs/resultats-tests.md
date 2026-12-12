# Résultats des tests

Date : 12/12/2026 21:09 — cluster minikube, namespace `projet-k8s`.

## Objectif 1 — Base de données PostgreSQL dans un Pod

### 1.1 Le pod de la base tourne
```
> kubectl get pods -n projet-k8s -l app=db
NAME                  READY   STATUS    RESTARTS   AGE
db-5796db7cbf-bbpqv   1/1     Running   0          85m
```
**Résultat : ✅ OK**

### 1.2 Nom de la base dans une ConfigMap, utilisateur et mot de passe dans un Secret
```
> kubectl get configmap db-config -n projet-k8s -o jsonpath='{.data}'
{"DB_HOST":"db-service","DB_NAME":"billcare","DB_PORT":"5432"}
```
```
> kubectl get secret db-secret -n projet-k8s -o jsonpath='{.data}' | sed -E 's/("DB_PASSWORD":")[^"]+/\1•••/'
{"DB_PASSWORD":"•••","DB_USER":"YXBw"}
```
```
> kubectl get deploy db -n projet-k8s -o jsonpath='{range .spec.template.spec.containers[0].env[*]}{.name} <- {.valueFrom.secretKeyRef.name}{.valueFrom.configMapKeyRef.name}{"\n"}{end}'
POSTGRES_USER <- db-secret
POSTGRES_PASSWORD <- db-secret
POSTGRES_DB <- db-config
PGDATA <- 
```
**Résultat : ✅ OK**

### 1.3 Volume persistant (PVC) monté sur la base
```
> kubectl get pvc db-pvc -n projet-k8s
NAME     STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
db-pvc   Bound    pvc-38b378de-5624-4575-8b8a-9bc842464091   1Gi        RWO            standard       <unset>                 30h
```
**Résultat : ✅ OK**

### 1.4 Les données restent après suppression du pod
```
> kubectl exec -n projet-k8s deploy/db -- psql -U app -d billcare -tAc "insert into factures (nom,montant,echeance) values ('TEST-PERSISTANCE',1,'2026-12-31') returning id, nom"
10|TEST-PERSISTANCE
INSERT 0 1
```
```
> kubectl delete pod -n projet-k8s db-5796db7cbf-bbpqv
pod "db-5796db7cbf-bbpqv" deleted from projet-k8s namespace
```
Ancien pod : `db-5796db7cbf-bbpqv` → nouveau pod : `db-5796db7cbf-7t5wr`

```
> kubectl exec -n projet-k8s deploy/db -- psql -U app -d billcare -tAc "select id, nom from factures where nom='TEST-PERSISTANCE'"
10|TEST-PERSISTANCE
```
**Résultat : ✅ OK**

## Objectif 2 — Application web NodeJS dans Docker et dans un Pod

### 2.1 L'image Docker de l'app existe dans le cluster
```
> minikube image ls | grep billcare
docker.io/library/billcare-web:1.2
docker.io/library/billcare-web:1.0
```
**Résultat : ✅ OK**

### 2.2 Les pods de l'app tournent
```
> kubectl get pods -n projet-k8s -l app=web
NAME                           READY   STATUS    RESTARTS   AGE
billcare-web-9f8bc58b5-2n9xn   1/1     Running   0          122m
billcare-web-9f8bc58b5-46sl5   1/1     Running   0          122m
```
**Résultat : ✅ OK**

### 2.3 Les variables d'environnement de connexion sont bien reçues
```
> kubectl exec -n projet-k8s deploy/billcare-web -- sh -c 'env | grep ^DB_ | sort | sed -E "s/(DB_PASSWORD=).*/\1•••/"'
DB_HOST=db-service
DB_NAME=billcare
DB_PASSWORD=•••
DB_PORT=5432
DB_SERVICE_PORT=tcp://10.100.181.221:5432
DB_SERVICE_PORT_5432_TCP=tcp://10.100.181.221:5432
DB_SERVICE_PORT_5432_TCP_ADDR=10.100.181.221
DB_SERVICE_PORT_5432_TCP_PORT=5432
DB_SERVICE_PORT_5432_TCP_PROTO=tcp
DB_SERVICE_SERVICE_HOST=10.100.181.221
DB_SERVICE_SERVICE_PORT=5432
DB_USER=app
```
**Résultat : ✅ OK**

### 2.4 L'app est connectée à la base
```
> kubectl exec -n projet-k8s deploy/billcare-web -- wget -qO- http://localhost:3000/health
{"status":"ok","db":"ok"}
```
**Résultat : ✅ OK**

## Objectif 3 — Service ClusterIP pour la base

### 3.1 db-service est de type ClusterIP
```
> kubectl get svc db-service -n projet-k8s
NAME         TYPE        CLUSTER-IP       EXTERNAL-IP   PORT(S)    AGE
db-service   ClusterIP   10.100.181.221   <none>        5432/TCP   30h
```
**Résultat : ✅ OK**

### 3.2 L'app utilise db-service pour joindre la base
```
> kubectl exec -n projet-k8s deploy/billcare-web -- nc -zv -w 3 db-service 5432
db-service (10.100.181.221:5432) open
```
**Résultat : ✅ OK**

### 3.3 La base n'est pas joignable depuis l'extérieur du cluster
Test depuis le nœud minikube vers `192.168.49.2:5432` (aucun port de la base n'est ouvert vers l'extérieur) :

```
> minikube ssh "nc -zv -w 3 192.168.49.2 5432 && echo OUVERT || echo FERME"
nc: connect to 192.168.49.2 port 5432 (tcp) failed: Connection refused
FERME
```
**Résultat : ✅ OK**

### 3.4 Un pod qui n'est pas l'app ne peut pas joindre la base (NetworkPolicy)
```
> kubectl run test-intrus -n projet-k8s --rm -i --restart=Never --image=busybox:1.36 --command -- sh -c 'nc -zv -w 3 db-service 5432 && echo OUVERT || echo BLOQUE'
nc: db-service (10.100.181.221:5432): Connection timed out
BLOQUE
pod "test-intrus" deleted from projet-k8s namespace
```
**Résultat : ✅ OK**

## Objectif 4 — App accessible depuis l'extérieur (NodePort et Internet)

### 4.1 web-service est de type NodePort
```
> kubectl get svc web-service -n projet-k8s
NAME          TYPE       CLUSTER-IP       EXTERNAL-IP   PORT(S)          AGE
web-service   NodePort   10.110.125.172   <none>        3000:30080/TCP   30h
```
**Résultat : ✅ OK**

### 4.2 Accès depuis le PC (hors du cluster) via minikube service
URL obtenue : `http://127.0.0.1:59023`

```
> curl -s -o /dev/null -w 'page d accueil : HTTP %{http_code}\n' http://127.0.0.1:59023/
page d accueil : HTTP 200
```
```
> curl -s http://127.0.0.1:59023/health
{"status":"ok","db":"ok"}
```
```
> curl -s http://127.0.0.1:59023/api/info
{"pod":"billcare-web-9f8bc58b5-46sl5","categories":["Logement","Énergie","Téléphone","Abonnements","Assurance","Transport","Autre"]}
```
**Résultat : ✅ OK**

### 4.3 Lecture et écriture depuis l'extérieur
```
> curl -s -X POST http://127.0.0.1:59023/api/factures -H 'Content-Type: application/json' -d '{"nom":"TEST-EXTERIEUR","montant":5,"echeance":"2026-12-31","categorie":"Autre"}'
{"id":11,"nom":"TEST-EXTERIEUR","montant":5,"echeance":"2026-12-31","categorie":"Autre","payee":false,"payee_le":null,"recurrente":false,"note":null,"cree_par_pod":"billcare-web-9f8bc58b5-46sl5","cree_le":"2026-12-12T20:09:55.966Z"}
```
```
> curl -s -o /dev/null -w 'suppression : HTTP %{http_code}\n' -X DELETE http://127.0.0.1:59023/api/factures/11
suppression : HTTP 204
```
**Résultat : ✅ OK**

### 4.4 Les 2 pods de l'app se partagent les requêtes
```
> for i in 1 2 3 4 5 6 7 8; do curl -s http://127.0.0.1:59023/api/info | grep -oE '"pod":"[^"]+"'; done | sort | uniq -c
      5 "pod":"billcare-web-9f8bc58b5-2n9xn"
      3 "pod":"billcare-web-9f8bc58b5-46sl5"
```
**Résultat : ✅ OK**

### 4.5 Sécurité : les règles réseau sont en place
```
> kubectl get networkpolicy -n projet-k8s
NAME                         POD-SELECTOR   AGE
autoriser-acces-web          app=web        30h
base-uniquement-depuis-app   app=db         30h
tout-refuser-par-defaut      <none>         30h
```
**Résultat : ✅ OK**

### 4.6 Accès depuis Internet en HTTPS (tunnel Cloudflare)
```
> kubectl get pods -n projet-k8s -l app=tunnel
NAME                           READY   STATUS    RESTARTS   AGE
cloudflared-64f6d958d4-xk257   1/1     Running   0          13m
```
```
> curl -s -o /dev/null -w 'page d accueil : HTTP %{http_code}, certificat %{ssl_verify_result}' https://<adresse>.trycloudflare.com/
page d accueil : HTTP 200, certificat 0
```
```
> curl -s https://<adresse>.trycloudflare.com/health
{"status":"ok","db":"ok"}
```
(`certificat 0` = certificat HTTPS valide. L'adresse réelle change à chaque redémarrage du tunnel.)

**Résultat : ✅ OK**

## Bilan

- Tests réussis : **18**
- Tests échoués : **0**
