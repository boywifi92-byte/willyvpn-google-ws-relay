# WillyVPN Google WS Relay

Relais WebSocket **VLESS** minimal et configurable, conçu pour être exécuté sur Google Cloud Run et transférer les connexions vers un serveur Xray contrôlé par l'administrateur.

> Le dépôt est public. N'y publiez jamais d'adresse IP privée, d'UUID réel, de jeton, de clé GCP ou d'identifiant d'infrastructure.

## Architecture

```
Client VLESS / WebSocket / TLS
        |
        | HTTPS :443 (terminaison TLS Cloud Run)
        v
Cloud Run — Node.js — port 8080
        |
        | WebSocket vers une destination fixe configurée côté serveur
        v
Xray-core sur VPS — VLESS / WS
```

Le relais ne choisit jamais sa destination à partir d'un paramètre fourni par le client. Une seule destination amont est configurée avec des variables d'environnement. Le chemin WebSocket entrant doit correspondre exactement au chemin configuré.

## Fonctionnalités

- Proxy WebSocket bidirectionnel avec backpressure.
- Destination amont fixe, définie par variables d'environnement.
- Validation stricte du chemin et de la configuration.
- Endpoint de santé HTTP `/healthz`.
- Limite configurable de connexions simultanées.
- Fermeture propre et gestion des erreurs/fermetures.
- Tests automatisés et image Docker non-root.
- Compatible avec la terminaison TLS Cloud Run et les connexions WebSocket longues.

## Configuration

Copiez `.env.example` vers un fichier local non versionné, puis renseignez les valeurs de votre infrastructure.

| Variable | Requise | Défaut | Description |
|---|---:|---|---|
| `PORT` | non | `8080` | Port HTTP fourni par Cloud Run |
| `UPSTREAM_WS_URL` | oui | — | URL WebSocket amont, par ex. `ws://VPS:10000/revendeur1` |
| `INBOUND_PATH` | oui | — | Chemin exact attendu, commençant par `/` |
| `MAX_CONNECTIONS` | non | `200` | Nombre maximal de connexions simultanées |
| `CONNECT_TIMEOUT_MS` | non | `10000` | Délai maximal de connexion à Xray |
| `PING_INTERVAL_MS` | non | `30000` | Intervalle de ping WebSocket |
| `UPSTREAM_TLS_REJECT_UNAUTHORIZED` | non | `true` | Vérification TLS si l'amont est en WSS |

Les variables `UPSTREAM_WS_URL` et `INBOUND_PATH` sont obligatoires : le service refuse de démarrer si elles sont absentes ou invalides. En production, utilisez un amont privé ou protégé par des règles réseau.

## Développement local

Prérequis : Node.js 20 ou supérieur.

```bash
cp .env.example .env
npm install
npm test
npm start
```

Le relais sera disponible sur `http://localhost:8080/healthz`. Pour un test de transfert complet, démarrez un serveur WebSocket amont de test puis configurez `UPSTREAM_WS_URL`.

## Docker

```bash
docker build -t willyvpn-google-ws-relay .
docker run --rm -p 8080:8080 --env-file .env willyvpn-google-ws-relay
```

## Déploiement Cloud Run

Voir [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). Cloud Run termine TLS en entrée ; le conteneur écoute en HTTP sur le port fourni par `PORT`. Activez les connexions HTTP/2 uniquement si votre architecture le nécessite. La durée maximale d'une requête Cloud Run est limitée par la configuration du service (jusqu'à 60 minutes) : les clients doivent pouvoir se reconnecter.

## Sécurité et limites

- Ne configurez pas de destination fournie par l'URL, le header Host ou le client.
- N'activez pas la désactivation de la vérification TLS en production.
- Restreignez l'accès réseau au serveur Xray et utilisez un pare-feu.
- Définissez des quotas Cloud Run et surveillez les connexions et coûts.
- Le paramètre `allowInsecure` côté client ne configure pas la validation TLS du relais.
- L'utilisation de domaines/SNI tiers ou d'une technique dite de domain fronting n'est ni garantie ni validée par ce projet. Les fournisseurs peuvent bloquer ce comportement.
- Le relais ne contient aucune UUID, IP VPS, clé ou configuration client réelle.

## État

Phase initiale : code du relais, validation, tests, Docker et CI. Le déploiement Cloud Run et le raccordement à un VPS seront réalisés après validation des paramètres d'infrastructure.