import http from "node:http";
import { loadConfig } from "./config.js";
import { attachWebSocketRelay } from "./proxy.js";

const config = loadConfig();

const server = http.createServer((request, response) => {
  if (request.method === "GET" && request.url === "/healthz") {
    response.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
    response.end(JSON.stringify({ status: "ok" }));
    return;
  }
  response.writeHead(404, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify({ error: "not_found" }));
});

const relay = attachWebSocketRelay(server, config);

server.listen(config.port, "0.0.0.0", () => {
  console.log(`WillyVPN WS relay listening on port ${config.port}`);
});

function shutdown(signal) {
  console.log(`${signal} received; shutting down`);
  relay.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
}

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
