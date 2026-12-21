# Installation locale

## Prérequis

- Node.js 20+
- npm
- Un endpoint WebSocket amont de test ou votre propre serveur Xray de préproduction

## Étapes

```bash
git clone https://github.com/boywifi92-byte/willyvpn-google-ws-relay.git
cd willyvpn-google-ws-relay
cp .env.example .env
npm install
npm run check
npm test
npm start
```

Adaptez `.env` à votre environnement. Le fichier `.env` est ignoré par Git.

## Vérification HTTP

```bash
curl -i http://localhost:8080/healthz
```

Attendu : HTTP 200 et `{"status":"ok"}`.

## Important

La configuration d'exemple utilise localhost comme destination de démonstration. Elle ne fonctionnera pas comme relais vers un VPS distant tant que `UPSTREAM_WS_URL` et `INBOUND_PATH` n'ont pas été configurés. Ne partagez jamais le fichier `.env`.
