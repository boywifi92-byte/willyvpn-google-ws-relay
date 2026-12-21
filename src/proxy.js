import WebSocket, { WebSocketServer } from "ws";

const OPEN = WebSocket.OPEN;
const CLOSING = WebSocket.CLOSING;
const CLOSED = WebSocket.CLOSED;

export function attachWebSocketRelay(server, config, logger = console) {
  const wss = new WebSocketServer({
    noServer: true,
    perMessageDeflate: false,
    maxPayload: 1024 * 1024,
  });
  const active = new Set();
  let shuttingDown = false;

  function rejectUpgrade(socket, status, message) {
    if (socket.destroyed) return;
    socket.write(`HTTP/1.1 ${status} ${message}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    socket.destroy();
  }

  server.on("upgrade", (request, socket, head) => {
    let pathname;
    try {
      pathname = new URL(request.url, "http://localhost").pathname;
    } catch {
      rejectUpgrade(socket, "400", "Bad Request");
      return;
    }

    if (shuttingDown) return rejectUpgrade(socket, "503", "Service Unavailable");
    if (pathname !== config.inboundPath) return rejectUpgrade(socket, "404", "Not Found");
    if (active.size >= config.maxConnections) return rejectUpgrade(socket, "503", "Service Unavailable");

    wss.handleUpgrade(request, socket, head, (client) => {
      active.add(client);
      relayConnection(client);
    });
  });

  function relayConnection(client) {
    let upstream;
    let settled = false;
    const connectTimer = setTimeout(() => {
      if (upstream && upstream.readyState !== OPEN) {
        upstream.terminate();
        client.close(1013, "Upstream connection timeout");
      }
    }, config.connectTimeoutMs);

    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(connectTimer);
      active.delete(client);
      if (upstream && upstream.readyState !== CLOSED) upstream.close();
    };

    try {
      upstream = new WebSocket(config.upstreamUrl, {
        perMessageDeflate: false,
        rejectUnauthorized: config.upstreamTlsRejectUnauthorized,
        maxPayload: 1024 * 1024,
      });
    } catch (error) {
      logger.error("Unable to create upstream websocket", error);
      client.close(1011, "Upstream unavailable");
      finish();
      return;
    }

    upstream.on("open", () => {
      clearTimeout(connectTimer);
    });

    client.on("message", (data, isBinary) => {
      if (upstream.readyState === OPEN) upstream.send(data, { binary: isBinary });
    });
    upstream.on("message", (data, isBinary) => {
      if (client.readyState === OPEN) client.send(data, { binary: isBinary });
    });

    client.on("close", () => {
      if (upstream.readyState === OPEN) upstream.close();
      finish();
    });
    upstream.on("close", () => {
      if (client.readyState === OPEN) client.close(1011, "Upstream closed");
      finish();
    });

    client.on("error", (error) => logger.warn("Client websocket error", error.message));
    upstream.on("error", (error) => {
      logger.warn("Upstream websocket error", error.message);
      if (client.readyState === OPEN) client.close(1011, "Upstream unavailable");
      finish();
    });

    const pingTimer = setInterval(() => {
      if (client.readyState === OPEN) client.ping();
      if (upstream.readyState === OPEN) upstream.ping();
    }, config.pingIntervalMs);
    pingTimer.unref();

    const cleanup = finish;
    client.once("close", () => clearInterval(pingTimer));
    upstream.once("close", () => clearInterval(pingTimer));
    client.once("error", cleanup);
  }

  return {
    get connectionCount() { return active.size; },
    close() {
      shuttingDown = true;
      for (const client of active) {
        if (client.readyState === OPEN) client.close(1001, "Server shutting down");
        else if (client.readyState !== CLOSED && client.readyState !== CLOSING) client.terminate();
      }
      wss.close();
    },
  };
}
