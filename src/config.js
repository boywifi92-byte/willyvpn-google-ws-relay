const DEFAULTS = {
  port: 8080,
  maxConnections: 200,
  connectTimeoutMs: 10_000,
  pingIntervalMs: 30_000,
};

function positiveInteger(value, name, fallback) {
  if (value === undefined || value === "") return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

function validatePath(value) {
  if (typeof value !== "string" || !value.startsWith("/") ||
      value.length > 128 || value.includes("?") || value.includes("#") ||
      value.includes("..") || !/^\/[A-Za-z0-9/_-]*$/.test(value)) {
    throw new Error("INBOUND_PATH must be a simple absolute URL path");
  }
  return value;
}

function validateUpstream(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error("UPSTREAM_WS_URL must be a valid ws:// or wss:// URL");
  }
  if (!["ws:", "wss:"].includes(url.protocol) || !url.hostname ||
      url.username || url.password || url.hash) {
    throw new Error("UPSTREAM_WS_URL must use ws:// or wss:// without credentials or fragment");
  }
  return url;
}

export function loadConfig(env = process.env) {
  const upstreamUrl = validateUpstream(env.UPSTREAM_WS_URL);
  const inboundPath = validatePath(env.INBOUND_PATH);
  if (upstreamUrl.pathname !== inboundPath || upstreamUrl.search) {
    throw new Error("The upstream URL path must exactly match INBOUND_PATH and contain no query");
  }

  const tlsValue = (env.UPSTREAM_TLS_REJECT_UNAUTHORIZED ?? "true").toLowerCase();
  if (!["true", "false"].includes(tlsValue)) {
    throw new Error("UPSTREAM_TLS_REJECT_UNAUTHORIZED must be true or false");
  }

  return Object.freeze({
    port: positiveInteger(env.PORT, "PORT", DEFAULTS.port),
    maxConnections: positiveInteger(env.MAX_CONNECTIONS, "MAX_CONNECTIONS", DEFAULTS.maxConnections),
    connectTimeoutMs: positiveInteger(env.CONNECT_TIMEOUT_MS, "CONNECT_TIMEOUT_MS", DEFAULTS.connectTimeoutMs),
    pingIntervalMs: positiveInteger(env.PING_INTERVAL_MS, "PING_INTERVAL_MS", DEFAULTS.pingIntervalMs),
    inboundPath,
    upstreamUrl: upstreamUrl.toString(),
    upstreamTlsRejectUnauthorized: tlsValue === "true",
  });
}
