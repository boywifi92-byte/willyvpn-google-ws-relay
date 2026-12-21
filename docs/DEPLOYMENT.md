# Déploiement sur Google Cloud Run

## Préparation

1. Créez ou sélectionnez un projet Google Cloud.
2. Activez Cloud Run et Artifact Registry.
3. Configurez l'authentification Google Cloud avec votre compte ou un compte de service dédié.
4. Construisez et publiez l'image depuis le dépôt.
5. Déployez le conteneur en écoutant sur le port `8080` (ou le port injecté par Cloud Run).

## Variables Cloud Run

Configurez au minimum :

- `UPSTREAM_WS_URL` : URL complète de votre endpoint WebSocket Xray.
- `INBOUND_PATH` : chemin WebSocket exact, identique au chemin de l'URL amont.

Les paramètres non sensibles peuvent être définis directement dans la configuration du service. Placez les secrets éventuels dans Secret Manager et accordez au compte de service uniquement les permissions nécessaires.

## Paramètres de service recommandés pour commencer

- Ingress : selon votre besoin d'accès ; public si les clients doivent se connecter sans authentification Google.
- Port conteneur : `8080`.
- CPU : allocation pendant le traitement de la requête pour un service de relais.
- Concurrence : commencez avec une valeur modérée et faites des tests de charge.
- Timeout : jusqu'à la limite Cloud Run autorisée (maximum 60 minutes).
- Min instances : 0 pour réduire le coût au repos, ou 1 si le démarrage à froid est inacceptable.
- Max instances : définissez une limite afin de maîtriser le coût et la charge du VPS.

Les WebSockets Cloud Run sont des requêtes longues. Le client doit gérer les déconnexions et la reconnexion. Vérifiez les limites de durée, de concurrence, de bande passante et de facturation de votre région et de votre offre.

## Réseau amont

Cloud Run doit pouvoir joindre l'adresse et le port du serveur Xray. Si l'amont est privé, configurez le réseau/VPC et les règles de pare-feu nécessaires. Ne rendez pas le port Xray accessible à tout Internet sans restriction.

## Validation après déploiement

- `GET /healthz` doit répondre HTTP 200 avec `{"status":"ok"}`.
- Un WebSocket sur le chemin configuré doit atteindre uniquement l'amont configuré.
- Tout autre chemin doit être refusé.
- Testez les reconnexions, la fermeture côté client, les limites de connexions et les journaux.
