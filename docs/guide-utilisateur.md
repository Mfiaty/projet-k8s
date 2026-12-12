# Guide utilisateur

billcare sert à suivre ses factures du mois.

## Ouvrir l'app

```powershell
minikube service web-service -n projet-k8s
```

En haut, le badge vert **PostgreSQL connecté** indique que tout fonctionne.

## Le menu (en bas)

| Onglet | Sert à |
|---|---|
| Factures | Voir et gérer les factures du mois |
| Calendrier | Voir les factures jour par jour |
| Stats | Voir les dépenses par catégorie et sur 6 mois |
| Abonnements | Voir les factures qui reviennent chaque mois |
| Système | Voir quel pod répond et l'état de la base |

## Changer de mois

Cliquer sur les flèches **‹** et **›** à côté du mois.

## Ajouter une facture

1. Cliquer sur le bouton **+** en bas à droite.
2. Remplir le nom, le montant, la date et la catégorie.
3. Cliquer sur **Ajouter**.

## Marquer une facture payée

Cliquer sur le rond à gauche de la facture.
Cliquer à nouveau pour annuler.

## Modifier une facture

1. Cliquer sur la facture.
2. Changer ce qu'il faut.
3. Cliquer sur **Enregistrer**.

## Supprimer une facture

1. Cliquer sur la facture.
2. Cliquer sur **Supprimer**.

## Créer un abonnement

Dans une facture, cocher **Tous les mois**.
La facture sera recréée automatiquement chaque mois.

Pour l'arrêter : onglet **Abonnements**, puis bouton d'arrêt à côté de l'abonnement.

## Si ça ne marche pas

| Problème | Solution |
|---|---|
| Badge rouge **Base injoignable** | Attendre un peu, puis recharger la page |
| La page ne s'ouvre pas | Relancer `minikube service web-service -n projet-k8s` |
