# Architecture technique

## Flux

1. Le client établit une connexion WebSocket HTTPS vers Cloud Run.
2. Cloud Run termine TLS et transmet la requête HTTP au conteneur.
3. Le serveur valide le chemin entrant exact.
4. Le relais ouvre une connexion WebSocket vers l'URL amont fixe.
5. Les trames sont transférées dans les deux sens.
6. Une fermeture ou une erreur d'un côté entraîne la fermeture de l'autre côté.

## Frontières de sécurité

- La destination amont est une configuration serveur, jamais une donnée client.
- Les requêtes HTTP ordinaires ne reçoivent qu'une réponse de santé ou 404.
- Le chemin entrant est validé contre une expression restrictive.
- La taille maximale d'une trame est limitée à 1 Mio.
- Le nombre de connexions est plafonné par instance.
- La compression WebSocket est désactivée pour limiter le coût CPU et la complexité.
- La validation des certificats TLS amont est activée par défaut.

## Exploitation

Le service est stateless : chaque instance Cloud Run gère ses propres connexions. Le VPS amont doit supporter le nombre agrégé de connexions provenant de toutes les instances. Fixez les limites Cloud Run et VPS en cohérence. Ajoutez des métriques et alertes avant une mise en production à grande échelle.
